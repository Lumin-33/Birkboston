// test-fb-capi.js
const bizSdk = require('facebook-nodejs-business-sdk');
const { FacebookAdsApi, EventRequest, ServerEvent, UserData, CustomData } = bizSdk;

const ACCESS_TOKEN = process.env.FB_ACCESS_TOKEN || 'your_fb_access_token_here'; // Mets ici ton vrai token
const PIXEL_ID = process.env.FB_PIXEL_ID || 'your_fb_pixel_id_here';         // Mets ici ton vrai pixel id

FacebookAdsApi.init(ACCESS_TOKEN);

const userData = new UserData()
  .setEmails(['test@email.com']);

const customData = new CustomData()
  .setValue(99)
  .setCurrency('EUR');

const serverEvent = new ServerEvent()
  .setEventName('Purchase')
  .setEventTime(Math.floor(Date.now() / 1000))
  .setUserData(userData)
  .setCustomData(customData);

console.log("typeof serverEvent.normalize:", typeof serverEvent.normalize);

const eventRequest = new EventRequest(ACCESS_TOKEN, PIXEL_ID)
  .setEvents([serverEvent]);

eventRequest.execute()
  .then(res => {
    console.log('[FB CAPI Test] Success:', res);
  })
  .catch(err => {
    console.error('[FB CAPI Test] Error:', err);
  });

