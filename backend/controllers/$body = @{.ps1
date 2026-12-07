$body = @{
    email = "souvikporey702@gmail.com"
} | ConvertTo-Json -Compress

try {
    Invoke-WebRequest `
        -Uri "https://skillmatrix-backend-fresh.onrender.com/api/auth/forgot-password" `
        -Method POST `
        -ContentType "application/json" `
        -Headers @{
            Origin = "https://skill-matrix-mern-jp3xftks5-skill-matrix.vercel.app"
        } `
        -Body $body
}
catch {
    Write-Host "HTTP Status:" ([int]$_.Exception.Response.StatusCode)
    Write-Host "Error:" $_.Exception.Message

    if ($_.ErrorDetails.Message) {
        Write-Host "Response Body:"
        Write-Host $_.ErrorDetails.Message
    }
}