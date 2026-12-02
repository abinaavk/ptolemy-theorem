import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'browser.spec.mjs',workers:1,
  use:{baseURL:'http://127.0.0.1:5128',viewport:{width:1440,height:1050},colorScheme:'dark',reducedMotion:'reduce'},
  webServer:{command:`${process.env.PYTHON || 'python3'} app.py`,url:'http://127.0.0.1:5128',env:{PORT:'5128'},reuseExistingServer:false},
});
