# scripts/scrape-nike-mind.ps1

$body = @{ 
    url = "https://www.nike.com/fr/t/mules-davant-match-mind-001-pour-2YHliYUW/HQ4307-600"
    shop_id = "freshmode"
    category_slug = "chaussures"
    category_name = "Chaussures"
    category_label = "Main"
} | ConvertTo-Json

Write-Host "Envoi de la requête de scraping pour Nike Mind 001..." -ForegroundColor Cyan

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/scrape-any" -Method Post -ContentType "application/json" -Body $body
    Write-Host "Succès ! Produit ajouté :" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Erreur lors du scraping : $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails) {
        Write-Host "Détails : $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}
