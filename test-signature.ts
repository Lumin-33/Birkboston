import { computeSogecommerceSignature } from '@/lib/payment/compute-sogecommerce-signature';

const testPayload = {
  vads_action_mode: 'INTERACTIVE',
  vads_amount: '80000',
  vads_auth_mode: 'FULL',
  vads_auth_number: '3fd6a9',
  vads_auth_result: '00',
  vads_bank_product: 'MCC',
  vads_brand_management: '{"userChoice":false,"brandList":"CB|MASTERCARD","brand":"CB"}',
  vads_capture_delay: '0',
  vads_card_brand: 'CB',
  vads_card_country: 'GL',
  vads_card_nature: 'CONSUMER',
  vads_card_number: '510001XXXXXX0114',
  vads_card_product_category: 'DEBIT',
  vads_ctx_mode: 'TEST',
  vads_currency: '978',
  vads_cust_address: 'Adresse non renseignée',
  vads_cust_city: 'Ville inconnue',
  vads_cust_country: 'FR',
  vads_cust_email: 'test@test.com',
  vads_cust_first_name: 'Client',
  vads_cust_last_name: 'Web',
  vads_cust_name: 'Client Web',
  vads_cust_zip: '00000',
  vads_effective_amount: '80000',
  vads_effective_creation_date: '20250521221626',
  vads_effective_currency: '978',
  vads_expiry_month: '3',
  vads_expiry_year: '2030',
  vads_language: 'fr',
  vads_operation_type: 'DEBIT',
  vads_order_id: 'ORDER-1747865785498',
  vads_page_action: 'PAYMENT',
  vads_pays_ip: 'FR',

  vads_payment_config: 'SINGLE',
  vads_payment_src: 'EC',
  vads_presentation_date: '20250521221626',
  vads_result: '00',
  vads_sequence_number: '1',
  vads_site_id: '61274973',
  vads_threeds_auth_type: 'FRICTIONLESS',
  vads_threeds_cavv: 'P**************************=',
  vads_threeds_eci: '05',
  vads_threeds_enrolled: 'Y',
  vads_threeds_exit_status: '10',
  vads_threeds_status: 'Y',
  vads_tid: '001',
  vads_trans_date: '20250521221626',
  vads_trans_id: '154689',
  vads_trans_status: 'AUTHORISED',
  vads_trans_uuid: 'e0ec1feb7e034dda8a5ef2e472d30946',
  vads_url_check_src: 'PAY',
  vads_validation_mode: '0',
  vads_version: 'V2',
  vads_warranty_result: 'YES',
  vads_payment_certificate: 'your_payment_certificate_here',
};

const expected = 'your_expected_signature_here';

const actual = computeSogecommerceSignature(testPayload, testPayload.vads_payment_certificate);

console.log('✅ Signature attendue:', expected);
console.log('🧪 Signature générée:', actual);
console.log('🎯 Match:', expected === actual ? 'YES' : 'NO');