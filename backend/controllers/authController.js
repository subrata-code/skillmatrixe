const User = require("../model/User");
const Employee = require("../model/Employee");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const sendEmail = require("../utils/sendEmail");

// ======================================================
// GENERATE 6 DIGIT CODE
// ======================================================

const generateVerificationCode = () => {
    return Math.floor(
        100000 + Math.random() * 900000
    ).toString();
};

const getVerificationEmailErrorMessage = (error) => {
    const message = error?.message || "";

    if (/EMAIL_FROM address must match EMAIL_USER/i.test(message)) {
        return "EMAIL_FROM must use the same Gmail address configured in EMAIL_USER.";
    }

    if (
        error?.code === "EAUTH" ||
        /invalid login|username and password not accepted/i.test(message)
    ) {
        return "Gmail authentication failed. Set EMAIL_PASS to a Google App Password for EMAIL_USER.";
    }

    if (
        /Email service is not configured|EMAIL_USER, EMAIL_PASS, and EMAIL_FROM/i.test(
            message
        )
    ) {
        return "Email service is not configured. Set GOOGLE_SCRIPT_URL or GOOGLE_SCRIPT_DEPLOYMENT_ID in your backend environment.";
    }

    if (
        /GOOGLE_SCRIPT_URL|Google Apps Script|timed out|Failed to reach Google Apps Script/i.test(
            message
        )
    ) {
        return message;
    }

    return "Unable to send verification email. Check your email configuration and try again.";
};


// ======================================================
// GENERATE UNIQUE EMPLOYEE ID
// Format: EMP + exactly 6 digits
// Example: EMP123456
// ======================================================

const generateUniqueEmployeeId = async () => {
    let employeeId;
    let exists = true;

    while (exists) {
        const randomNumber = Math.floor(
            100000 + Math.random() * 900000
        );

        employeeId = `EMP${randomNumber}`;

        exists = await Employee.exists({
            employeeId
        });
    }

    return employeeId;
};

// ======================================================
// SEND ADMIN VERIFICATION EMAIL
// ======================================================

const sendAdminVerificationEmail = async (
    email,
    fullName,
    code
) => {
    await sendEmail({
        to: email,
        subject: "SkillMatrix - Email Verification Code",

        html: `
            <div style="
                font-family: Arial, sans-serif;
                max-width: 600px;
                margin: auto;
                padding: 30px;
                border: 1px solid #ddd;
                border-radius: 10px;
            ">

                <h2 style="color:#2563eb;">
                    SkillMatrix Admin Registration
                </h2>

                <p>
                    Hello <strong>${fullName}</strong>,
                </p>

                <p>
                    You are creating a SkillMatrix Admin account.
                </p>

                <p>
                    Your verification code is:
                </p>

                <div style="
                    font-size:32px;
                    font-weight:bold;
                    letter-spacing:8px;
                    color:#2563eb;
                    padding:20px;
                    background:#f3f4f6;
                    text-align:center;
                    border-radius:8px;
                ">
                    ${code}
                </div>

                <p>
                    This verification code will expire in
                    <strong>10 minutes</strong>.
                </p>

                <p>
                    After verification, you will create your
                    admin password.
                </p>

                <hr>

                <p style="
                    color:#777;
                    font-size:12px;
                ">
                    SkillMatrix Admin Portal
                </p>

            </div>
        `
    });
};

// ======================================================
// SEND EMPLOYEE VERIFICATION EMAIL
// ======================================================

const sendVerificationEmail = async (
    email,
    fullName,
    code
) => {
    await sendEmail({
        to: email,
        subject: "SkillMatrix - Email Verification Code",

        html: `
            <div style="
                font-family: Arial, sans-serif;
                max-width: 600px;
                margin: auto;
                padding: 30px;
                border: 1px solid #ddd;
                border-radius: 10px;
            ">

                <h2 style="color:#2563eb;">
                    Welcome to SkillMatrix
                </h2>

                <p>
                    Hello <strong>${fullName}</strong>,
                </p>

                <p>
                    Thank you for creating your
                    SkillMatrix employee account.
                </p>

                <p>
                    Your email verification code is:
                </p>

                <div style="
                    font-size:32px;
                    font-weight:bold;
                    letter-spacing:8px;
                    color:#2563eb;
                    padding:20px;
                    background:#f3f4f6;
                    text-align:center;
                    border-radius:8px;
                ">
                    ${code}
                </div>

                <p>
                    This verification code will expire in
                    <strong>10 minutes</strong>.
                </p>

                <p>
                    If you did not create this account,
                    you can safely ignore this email.
                </p>

                <hr>

                <p style="
                    color:#777;
                    font-size:12px;
                ">
                    SkillMatrix Employee Portal
                </p>

            </div>
        `
    });
};

// ======================================================
// REGISTER USER
// POST /api/auth/register
// ======================================================

const registerUser = async (req, res) => {
    try {

        console.log("=================================");
        console.log("🔥 REGISTER API HIT");
        console.log("BODY:", req.body);
        console.log("=================================");

        const {
            fullName,
            email
        } = req.body;

        // ==================================================
        // VALIDATION
        // ==================================================

        if (!fullName || !email) {
            return res.status(400).json({
                success: false,
                message:
                    "Full name and email are required"
            });
        }

        const normalizedEmail =
            email.toLowerCase().trim();

        const normalizedName =
            fullName.trim();

        // ==================================================
        // EMAIL FORMAT
        // ==================================================

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message:
                    "Please enter a valid email address"
            });
        }

        // ==================================================
        // CHECK EXISTING USER
        // ==================================================

        const existingUser =
            await User.findOne({
                email: normalizedEmail
            });

        if (existingUser) {

            // Already verified
            if (existingUser.isEmailVerified) {
                return res.status(400).json({
                    success: false,
                    message:
                        "An account with this email already exists"
                });
            }

            // ==================================================
            // RESEND VERIFICATION
            // ==================================================

            const verificationCode =
                generateVerificationCode();

            const verificationCodeExpires =
                new Date(
                    Date.now() +
                    10 * 60 * 1000
                );

            existingUser.fullName =
                normalizedName;

            existingUser.verificationCode =
                verificationCode;

            existingUser.verificationCodeExpires =
                verificationCodeExpires;

            await existingUser.save();

            try {

                await sendVerificationEmail(
                    normalizedEmail,
                    normalizedName,
                    verificationCode
                );

            } catch (emailError) {

                console.error(
                    "❌ Verification email error:",
                    emailError
                );

                return res.status(502).json({
                    success: false,
                    message: getVerificationEmailErrorMessage(emailError)
                });
            }

            return res.status(200).json({
                success: true,
                message:
                    "Verification code sent to your email",
                email:
                    normalizedEmail
            });
        }

        // ==================================================
        // CREATE VERIFICATION CODE
        // ==================================================

        const verificationCode =
            generateVerificationCode();

        const verificationCodeExpires =
            new Date(
                Date.now() +
                10 * 60 * 1000
            );

        // ==================================================
        // CREATE EMPLOYEE
        // ==================================================

        const user =
            await User.create({

                fullName:
                    normalizedName,

                email:
                    normalizedEmail,

                password:
                    null,

                role:
                    "employee",

                isActive:
                    true,

                isEmailVerified:
                    false,

                verificationCode,

                verificationCodeExpires
            });

        console.log(
            "Employee registration created:",
            user._id
        );

        // ==================================================
        // SEND EMAIL
        // ==================================================

        try {

            await sendVerificationEmail(
                normalizedEmail,
                normalizedName,
                verificationCode
            );

        } catch (emailError) {

            console.error(
                "❌ Verification email error:",
                emailError
            );

            await User.findByIdAndDelete(
                user._id
            );

            return res.status(502).json({
                success: false,
                message: getVerificationEmailErrorMessage(emailError)
            });
        }

        // ==================================================
        // RESPONSE
        // ==================================================

        return res.status(201).json({
            success: true,

            message:
                "Verification code sent to your email",

            email:
                user.email,

            userId:
                user._id
        });

    } catch (error) {

        console.error(
            "❌ Registration Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Server error during registration"
        });
    }
};

// ======================================================
// VERIFY EMAIL
// POST /api/auth/verify
// ======================================================

const verifyEmail = async (req, res) => {
    try {

        console.log(
            "===== VERIFY EMAIL ====="
        );

        console.log(
            "BODY:",
            req.body
        );

        const {
            email,
            verificationCode
        } = req.body;

        if (
            !email ||
            !verificationCode
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Email and verification code are required"
            });
        }

        const normalizedEmail =
            email.toLowerCase().trim();

        const cleanCode =
            verificationCode
                .toString()
                .trim();

        // ==================================================
        // FIND USER
        // ==================================================

        const user =
            await User.findOne({
                email:
                    normalizedEmail
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message:
                    "User not found"
            });
        }

        // ==================================================
        // ALREADY VERIFIED
        // ==================================================

        if (user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message:
                    "Email is already verified"
            });
        }

        // ==================================================
        // CODE CHECK
        // ==================================================

        if (
            user.verificationCode !==
            cleanCode
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid verification code"
            });
        }

        // ==================================================
        // EXPIRATION
        // ==================================================

        if (
            !user.verificationCodeExpires ||
            user.verificationCodeExpires <
            new Date()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Verification code has expired"
            });
        }

        // ==================================================
        // VERIFY
        // ==================================================

        user.isEmailVerified =
            true;

        user.verificationCode =
            null;

        user.verificationCodeExpires =
            null;

        await user.save();

        return res.status(200).json({
            success: true,

            message:
                "Email verified successfully",

            user: {
                id:
                    user._id,

                fullName:
                    user.fullName,

                email:
                    user.email,

                role:
                    user.role
            }
        });

    } catch (error) {

        console.error(
            "❌ Verify Email Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Server error while verifying email"
        });
    }
};

// ======================================================
// SET PASSWORD
// POST /api/auth/set-password
// ======================================================

const setPassword = async (req, res) => {
    try {

        console.log(
            "===== SET PASSWORD ====="
        );

        console.log(
            "BODY:",
            req.body
        );

        const {
            email,
            password,
            confirmPassword
        } = req.body;

        // ==================================================
        // VALIDATION
        // ==================================================

        if (
            !email ||
            !password ||
            !confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Email, password and confirm password are required"
            });
        }

        if (
            password !==
            confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password and confirm password do not match"
            });
        }

        if (
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must be at least 8 characters long"
            });
        }

        const normalizedEmail =
            email.toLowerCase().trim();

        // ==================================================
        // FIND USER
        // ==================================================

        const user =
            await User.findOne({
                email:
                    normalizedEmail
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message:
                    "User not found"
            });
        }

        // ==================================================
        // EMAIL VERIFIED
        // ==================================================

        if (
            !user.isEmailVerified
        ) {
            return res.status(403).json({
                success: false,
                message:
                    "Please verify your email first"
            });
        }

        // ==================================================
        // PREVENT REPLACEMENT
        // ==================================================

        if (user.password) {
            return res.status(400).json({
                success: false,
                message:
                    "Password has already been created. Please login."
            });
        }

        // ==================================================
        // HASH PASSWORD
        // ==================================================

        const hashedPassword =
            await bcrypt.hash(
                password,
                10
            );

        user.password =
            hashedPassword;

        await user.save();

        console.log(
            "✅ PASSWORD CREATED:",
            user.email
        );

        return res.status(200).json({
            success: true,

            message:
                "Password created successfully. You can now login."
        });

    } catch (error) {

        console.error(
            "❌ Set Password Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Server error while creating password"
        });
    }
};

// ======================================================
// LOGIN USER
// POST /api/auth/login
// ======================================================

// ======================================================
// LOGIN USER
// POST /api/auth/login
// ======================================================

const loginUser = async (req, res) => {
    try {

        console.log("=================================");
        console.log("========== LOGIN REQUEST =========");
        console.log("=================================");

        const { email, password } = req.body;


        // ==================================================
        // VALIDATION
        // ==================================================

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }


        // ==================================================
        // NORMALIZE EMAIL
        // ==================================================

        const cleanEmail = email.trim().toLowerCase();

        // DO NOT trim password
        const loginPassword = password;


        console.log("Login Email:", cleanEmail);
        console.log("Password Length:", loginPassword.length);


        // ==================================================
        // FIND USER
        // ==================================================

        const user = await User.findOne({
            email: cleanEmail
        });


        if (!user) {

            console.log("❌ USER NOT FOUND");

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }


        console.log("✅ USER FOUND");
        console.log("User ID:", user._id.toString());
        console.log("Role:", user.role);


        // ==================================================
        // ACCOUNT STATUS
        // ==================================================

        if (user.isActive === false) {

            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated."
            });
        }


        // ==================================================
        // PASSWORD
        // ==================================================

        if (!user.password) {

            return res.status(401).json({
                success: false,
                message:
                    "Password has not been created. Please complete Set Password first."
            });
        }


        // ==================================================
        // CHECK PASSWORD
        // ==================================================

        const passwordMatch = await bcrypt.compare(
            loginPassword,
            user.password
        );


        if (!passwordMatch) {

            console.log("❌ PASSWORD DOES NOT MATCH");

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }


        console.log("✅ PASSWORD MATCH");


        // ==================================================
        // EMAIL VERIFICATION
        // ==================================================

        if (
            user.role === "employee" &&
            user.isEmailVerified !== true
        ) {

            return res.status(403).json({
                success: false,
                message:
                    "Please verify your email before logging in."
            });
        }


        // ==================================================
        // JWT SECRET
        // ==================================================

        if (!process.env.JWT_SECRET) {

            console.error("❌ JWT_SECRET missing");

            return res.status(500).json({
                success: false,
                message: "JWT_SECRET is not configured."
            });
        }


        // ==================================================
        // EMPLOYEE PROFILE
        // ==================================================

        let employee = null;


        if (user.role === "employee") {

            console.log("=================================");
            console.log("🔎 FINDING EMPLOYEE PROFILE");
            console.log("=================================");


            // --------------------------------------------------
            // FIND BY USER ID
            // --------------------------------------------------

            employee = await Employee.findOne({
                userId: user._id
            });


            // --------------------------------------------------
            // IF NOT FOUND, FIND BY EMAIL
            // --------------------------------------------------

            if (!employee) {

                console.log(
                    "⚠️ Employee not found by userId."
                );

                employee = await Employee.findOne({
                    email: cleanEmail
                });
            }


            // --------------------------------------------------
            // EXISTING EMPLOYEE FOUND
            // --------------------------------------------------

            if (employee) {

                console.log(
                    "✅ Employee found:",
                    employee.employeeId
                );

                // ------------------------------------------------
                // REPAIR OLD / INVALID EMPLOYEE ID
                // ------------------------------------------------
                // Required format: EMP + exactly 6 digits.
                // Examples:
                //   EMP123456  -> valid
                //   EMP0004    -> replaced
                //   EMP1788504820089 -> replaced
                const validEmployeeId =
                    /^EMP\d{6}$/.test(
                        String(employee.employeeId || "")
                    );

                if (!validEmployeeId) {
                    const oldEmployeeId =
                        employee.employeeId;

                    employee.employeeId =
                        await generateUniqueEmployeeId();

                    console.log(
                        "🔧 Employee ID repaired:",
                        oldEmployeeId,
                        "->",
                        employee.employeeId
                    );
                }


                // ------------------------------------------------
                // LINK OLD EMPLOYEE TO USER
                // ------------------------------------------------

                if (!employee.userId) {

                    console.log(
                        "🔧 Linking Employee to User..."
                    );

                    await Employee.updateOne(
                        {
                            _id: employee._id
                        },
                        {
                            $set: {
                                userId: user._id,
                                email: cleanEmail,
                                employeeId: employee.employeeId
                            }
                        }
                    );


                    employee.userId = user._id;
                    employee.email = cleanEmail;


                    console.log(
                        "✅ Employee linked successfully."
                    );
                } else if (employee.isModified("employeeId")) {
                    // Save a repaired employee ID even when the
                    // employee was already linked to this user.
                    await employee.save();
                }
            }


            // --------------------------------------------------
            // CREATE EMPLOYEE IF IT DOES NOT EXIST
            // --------------------------------------------------

            if (!employee) {

                console.log(
                    "⚠️ Employee profile does not exist."
                );

                console.log(
                    "🔧 Creating employee profile..."
                );


                // Generate a SAFE unique employee ID
                const employeeId =
                    await generateUniqueEmployeeId();


                // Get name
                const fullName =
                    String(
                        user.fullName || ""
                    ).trim();


                const nameParts =
                    fullName
                        .split(/\s+/)
                        .filter(Boolean);


                const firstName =
                    nameParts.shift() || "";


                const lastName =
                    nameParts.join(" ");


                employee =
                    await Employee.create({

                        userId: user._id,

                        employeeId: employeeId,

                        email: cleanEmail,

                        personalDetails: {

                            firstName: firstName,

                            lastName: lastName,

                            phone: "",

                            alternatePhone: "",

                            dateOfBirth: null,

                            gender: ""
                        },

                        education: [],

                        address: {

                            current: {},

                            permanent: {},

                            sameAsCurrent: false
                        },

                        skills: [],

                        isFresher: false,

                        workExperience: [],

                        bdmDetails: {

                            nonTechnicalSkills: [],

                            languagesKnown: [],

                            hobbies: [],

                            areasOfInterest: [],

                            keyStrengths: "",

                            additionalInformation: ""
                        },

                        profileCompleted: false
                    });


                console.log(
                    "✅ EMPLOYEE CREATED:",
                    employee.employeeId
                );
            }


            // --------------------------------------------------
            // FINAL CHECK
            // --------------------------------------------------

            if (!employee) {

                return res.status(500).json({
                    success: false,
                    message:
                        "Employee profile could not be loaded."
                });
            }
        }


        // ==================================================
        // CREATE JWT
        // ==================================================

        const token = jwt.sign(

            {
                userId: user._id.toString(),

                role: user.role
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "1d"
            }
        );


        // ==================================================
        // SAFE USER
        // ==================================================

        const safeUser = {

            id: user._id,

            fullName: user.fullName,

            email: user.email,

            role: user.role,

            employeeId:
                employee?.employeeId || null
        };


        // ==================================================
        // FINAL LOGIN RESPONSE
        // ==================================================

        console.log("=================================");
        console.log("✅ LOGIN SUCCESS");
        console.log("Email:", user.email);
        console.log("Role:", user.role);
        console.log(
            "Employee ID:",
            employee?.employeeId || "N/A"
        );
        console.log("=================================");


        return res.status(200).json({

            success: true,

            message: "Login successful.",

            token: token,

            user: safeUser,

            employee: employee || null,

            employeeId:
                employee?.employeeId || null
        });


    } catch (error) {

        console.error(
            "================================="
        );

        console.error(
            "❌ LOGIN SERVER ERROR"
        );

        console.error(
            error
        );

        console.error(
            "================================="
        );


        return res.status(500).json({

            success: false,

            message:
                "Server error during login.",

            error:
                error.message
        });
    }
};

const forgotPassword = async (
    req,
    res
) => {
    try {

        console.log(
            "===== FORGOT PASSWORD ====="
        );

        const {
            email
        } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message:
                    "Email is required"
            });
        }

        const cleanEmail =
            email.toLowerCase().trim();

        // ==================================================
        // EMPLOYEE ONLY
        // ==================================================

        const user =
            await User.findOne({
                email:
                    cleanEmail,

                role:
                    "employee"
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message:
                    "No employee account found with this email"
            });
        }

        if (
            user.isActive === false
        ) {
            return res.status(403).json({
                success: false,
                message:
                    "Your account has been deactivated"
            });
        }

        // ==================================================
        // GENERATE RESET CODE
        // ==================================================

        const resetCode =
            generateVerificationCode();

        const resetCodeExpires =
            new Date(
                Date.now() +
                10 * 60 * 1000
            );

        // ==================================================
        // SAVE USING ACTUAL MODEL FIELDS
        // ==================================================

        user.resetCode =
            resetCode;

        user.resetCodeExpires =
            resetCodeExpires;

        await user.save();

        // ==================================================
        // EMAIL
        // ==================================================


        // ==========================================
        // SEND PASSWORD RESET EMAIL
        // ==========================================

        try {
            await sendEmail({
                to: cleanEmail,
                subject: "SkillMatrix Password Reset Code",
                html: `
                <div style="
                    font-family: Arial, sans-serif;
                    max-width: 600px;
                    margin: auto;
                    padding: 30px;
                    border: 1px solid #e5e7eb;
                    border-radius: 12px;
                    background: #ffffff;
                ">
                    <h2 style="color: #1e293b;">
                        SkillMatrix Password Reset
                    </h2>

                    <p>
                        Hello <strong>${user.fullName}</strong>,
                    </p>

                    <p>
                        We received a request to reset your
                        SkillMatrix account password.
                    </p>

                    <p>Your password reset code is:</p>

                    <div style="
                        font-size: 32px;
                        font-weight: bold;
                        letter-spacing: 8px;
                        color: #2563eb;
                        background: #eff6ff;
                        padding: 20px;
                        text-align: center;
                        border-radius: 10px;
                        margin: 20px 0;
                    ">
                        ${resetCode}
                    </div>

                    <p>
                        This code will expire in
                        <strong>10 minutes</strong>.
                    </p>

                    <p>
                        If you did not request a password reset,
                        please ignore this email.
                    </p>

                    <hr />

                    <p style="color: #64748b; font-size: 12px;">
                        © ${new Date().getFullYear()} SkillMatrix
                    </p>
                </div>
            `,
            });
        } catch (emailError) {
            console.error("❌ Password reset email error:", emailError);

            user.resetCode = null;
            user.resetCodeExpires = null;
            await user.save();

            return res.status(502).json({
                success: false,
                message: getVerificationEmailErrorMessage(emailError)
            });
        }

        console.log("Reset code email sent to:", cleanEmail);

        return res.status(200).json({
            success: true,
            message: "Password reset code sent successfully",
        });


    } catch (error) {

        console.error(
            "❌ Forgot Password Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message
        });
    }
};

// ======================================================
// VERIFY RESET CODE
// POST /api/auth/verify-reset-code
// ======================================================

const verifyResetCode = async (
    req,
    res
) => {
    try {

        const {
            email,
            resetCode
        } = req.body;

        if (
            !email ||
            !resetCode
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Email and reset code are required"
            });
        }

        const cleanEmail =
            email.toLowerCase().trim();

        const cleanCode =
            resetCode
                .toString()
                .trim();

        const user =
            await User.findOne({
                email:
                    cleanEmail,

                role:
                    "employee"
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message:
                    "Employee account not found"
            });
        }

        // ==================================================
        // CODE CHECK
        // ==================================================

        if (
            user.resetCode !==
            cleanCode
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid reset code"
            });
        }

        // ==================================================
        // EXPIRATION
        // ==================================================

        if (
            !user.resetCodeExpires ||
            user.resetCodeExpires <
            new Date()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Reset code has expired"
            });
        }

        // ==================================================
        // IMPORTANT
        // Store temporary verification state
        //
        // We use resetCode itself as proof that
        // the code was verified. It will be cleared
        // only after password reset.
        // ==================================================

        return res.status(200).json({
            success: true,

            message:
                "Reset code verified successfully",

            email:
                cleanEmail
        });

    } catch (error) {

        console.error(
            "❌ Verify Reset Code Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message
        });
    }
};

// ======================================================
// RESET PASSWORD
// POST /api/auth/reset-password
// ======================================================

const resetPassword = async (
    req,
    res
) => {
    try {

        const {
            email,
            resetCode,
            newPassword,
            confirmPassword
        } = req.body;

        if (
            !email ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Email, new password and confirm password are required"
            });
        }

        if (
            newPassword !==
            confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Passwords do not match"
            });
        }

        if (
            newPassword.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must be at least 8 characters"
            });
        }

        const cleanEmail =
            email.toLowerCase().trim();

        const user =
            await User.findOne({
                email:
                    cleanEmail,

                role:
                    "employee"
            });

        if (!user) {
            return res.status(404).json({
                success: false,
                message:
                    "Employee account not found"
            });
        }

        // ==================================================
        // VERIFY RESET CODE AGAIN
        // ==================================================

        if (
            !resetCode ||
            user.resetCode !==
            resetCode
                .toString()
                .trim()
        ) {
            return res.status(403).json({
                success: false,
                message:
                    "Please verify the reset code first"
            });
        }

        if (
            !user.resetCodeExpires ||
            user.resetCodeExpires <
            new Date()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password reset session has expired"
            });
        }

        // ==================================================
        // HASH PASSWORD
        // ==================================================

        const hashedPassword =
            await bcrypt.hash(
                newPassword,
                10
            );

        user.password =
            hashedPassword;

        // ==================================================
        // CLEAR RESET DATA
        // ==================================================

        user.resetCode =
            null;

        user.resetCodeExpires =
            null;

        await user.save();

        console.log(
            "✅ PASSWORD RESET SUCCESS:",
            user.email
        );

        return res.status(200).json({
            success: true,

            message:
                "Password reset successfully"
        });

    } catch (error) {

        console.error(
            "❌ Reset Password Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message
        });
    }
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
    registerUser,
    verifyEmail,
    setPassword,
    loginUser,
    forgotPassword,
    verifyResetCode,
    resetPassword
};