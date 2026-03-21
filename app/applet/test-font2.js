(async () => {
  const res = await fetch('https://fonts.googleapis.com/css?family=Bangers', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_6_8) AppleWebKit/534.59.10 (KHTML, like Gecko) Version/5.1.9 Safari/534.59.10'
    }
  });
  console.log(await res.text());
})();
