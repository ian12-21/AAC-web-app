// Učitava se prije testova s emulatorima (--import): firebase-admin naziv bucketa čita
// iz FIREBASE_CONFIG pri initializeApp(), a to se dogodi već pri uvozu firebase.ts
process.env.FIREBASE_CONFIG = JSON.stringify({
  projectId: 'demo-aac-test',
  storageBucket: 'demo-aac-test.appspot.com',
});
