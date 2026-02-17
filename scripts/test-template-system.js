#!/usr/bin/env node
// scripts/test-template-system.js
// Test du système de templates

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function testEndpoint(name, url, options = {}) {
  console.log(`\n🧪 Test: ${name}`);
  console.log(`   URL: ${url}`);
  
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    
    if (response.ok) {
      console.log(`   ✅ Status: ${response.status}`);
      console.log(`   📦 Data:`, JSON.stringify(data, null, 2).substring(0, 200) + '...');
      return { success: true, data };
    } else {
      console.log(`   ❌ Status: ${response.status}`);
      console.log(`   Error:`, data);
      return { success: false, error: data };
    }
  } catch (error) {
    console.log(`   ❌ Network Error:`, error.message);
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('🚀 Test du Système de Templates');
  console.log('================================\n');
  
  const results = {
    passed: 0,
    failed: 0,
    total: 0
  };

  // Test 1: Liste des templates
  const test1 = await testEndpoint(
    'Liste des templates',
    `${BASE_URL}/api/dashboard/templates`
  );
  results.total++;
  if (test1.success) results.passed++; else results.failed++;

  // Test 2: Liste des boutiques
  const test2 = await testEndpoint(
    'Liste des boutiques',
    `${BASE_URL}/api/dashboard/all-shops`
  );
  results.total++;
  if (test2.success) results.passed++; else results.failed++;

  // Test 3: Config template (nécessite un shop_id)
  // On peut sauter ce test si pas de shop_id disponible
  if (test2.success && test2.data.shops?.length > 0) {
    const shopId = test2.data.shops[0].id;
    const test3 = await testEndpoint(
      'Config du template BirkBoston',
      `${BASE_URL}/api/dashboard/templates/birkboston/config?shop_id=${shopId}`
    );
    results.total++;
    if (test3.success) results.passed++; else results.failed++;
  } else {
    console.log('\n⚠️  Skipping template config test (no shops found)');
  }

  // Résumé
  console.log('\n================================');
  console.log('📊 Résumé des Tests');
  console.log('================================');
  console.log(`Total: ${results.total}`);
  console.log(`✅ Passés: ${results.passed}`);
  console.log(`❌ Échoués: ${results.failed}`);
  console.log('================================\n');

  if (results.failed === 0) {
    console.log('🎉 Tous les tests ont réussi!\n');
    process.exit(0);
  } else {
    console.log('⚠️  Certains tests ont échoué. Voir les détails ci-dessus.\n');
    process.exit(1);
  }
}

main();
