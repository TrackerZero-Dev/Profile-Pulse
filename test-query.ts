async function test() {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'query { Page(perPage: 1) { activities(userId: 121769, sort: ID_DESC) { ... on ListActivity { likeCount likes { name } } } } }' })
  });
  const json = await res.json();
  console.log(JSON.stringify(json));
}
test();
