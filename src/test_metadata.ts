import fetch from 'node-fetch';

async function test() {
  const url = 'https://earth-search.aws.element84.com/v1/search';
  
  const bodyB = {
    collections: ['sentinel-2-l2a'],
    datetime: '2020-06-13T00:00:00Z/2020-06-21T00:00:00Z',
    query: {
      "mgrs:utm_zone": { "eq": 56 },
      "mgrs:latitude_band": { "eq": "H" },
      "mgrs:grid_square": { "eq": "LJ" }
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyB)
  });

  const data: any = await res.json();
  console.log(`Found ${data.features.length} items for Newcastle 56HLJ:`);
  for (const feature of data.features) {
    console.log(`ID: ${feature.id}`);
    console.log(`BBOX:`, feature.bbox);
    console.log(`Href:`, feature.assets.visual?.href);
    console.log('---');
  }
}

test();
