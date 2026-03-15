const fetch = require('node-fetch');
async function test() {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'query { Page(perPage: 1) { activities(userId: 1) { ... on ListActivity { likeCount } } } }' })
  });
  const json = await res.json();
  console.log(JSON.stringify(json));
}
test();
