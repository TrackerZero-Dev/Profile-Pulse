fetch('http://localhost:3000/api/pulse?format=json&key=23f66f52-9ce8-4740-a58f-5b9c212761d2').then(res => {
  console.log('Status:', res.status);
  console.log('Headers:', res.headers.get('content-type'));
  return res.text();
}).then(text => console.log('Body:', text.substring(0, 100)));
