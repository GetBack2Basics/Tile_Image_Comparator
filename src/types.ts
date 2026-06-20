export type ComparisonMode = 'map' | 'image';

export type CompareTool = 'slider' | 'opacity' | 'difference' | 'side-by-side' | 'spyglass';

export interface MapPreset {
  id: string;
  name: string;
  description: string;
  leftUrl: string;
  rightUrl: string;
  leftName: string;
  rightName: string;
  bounds?: [[number, number], [number, number]]; // Left & Right overall bounds [lat, lng]
  center: [number, number];
  zoom: number;
}

export interface ImagePreset {
  id: string;
  name: string;
  description: string;
  leftUrl: string;
  rightUrl: string;
  leftLabel: string;
  rightLabel: string;
}

export const MAP_PRESETS: MapPreset[] = [
  {
    id: 'user-sentinel',
    name: 'Sentinel-2 Shared Extent (Sydney)',
    description: 'Highly aligned overlapping Sentinel-2A vs Sentinel-2B satellite imagery passes over the Sydney coastal basin.',
    leftUrl: 'https://titiler.xyz/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?url=https%3A%2F%2Fsentinel-cogs.s3.us-west-2.amazonaws.com%2Fsentinel-s2-l2a-cogs%2F56%2FH%2FLH%2F2020%2F6%2FS2B_56HLH_20200619_0_L2A%2FTCI.tif&format=png&tilesize=512&bidx=1&bidx=2&bidx=3',
    rightUrl: 'https://titiler.xyz/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?url=https%3A%2F%2Fsentinel-cogs.s3.us-west-2.amazonaws.com%2Fsentinel-s2-l2a-cogs%2F56%2FH%2FLH%2F2020%2F6%2FS2A_56HLH_20200614_0_L2A%2FTCI.tif&format=png&tilesize=512&bidx=1&bidx=2&bidx=3',
    leftName: 'S2B (2020-06-19)',
    rightName: 'S2A (2020-06-14)',
    bounds: [[-34.4210, 150.8240], [-33.4204, 151.9737]],
    center: [-33.9207, 151.3988],
    zoom: 9
  },
  {
    id: 'newcastle-sentinel',
    name: 'Sentinel-2 Shared Extent (Newcastle)',
    description: 'Overlapping temporal Sentinel-2 passes over the Newcastle, Hunter River, and Lake Macquarie area showing seasonal and agricultural change.',
    leftUrl: 'https://titiler.xyz/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?url=https%3A%2F%2Fsentinel-cogs.s3.us-west-2.amazonaws.com%2Fsentinel-s2-l2a-cogs%2F56%2FH%2FLJ%2F2020%2F6%2FS2B_56HLJ_20200619_0_L2A%2FTCI.tif&format=png&tilesize=512&bidx=1&bidx=2&bidx=3',
    rightUrl: 'https://titiler.xyz/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?url=https%3A%2F%2Fsentinel-cogs.s3.us-west-2.amazonaws.com%2Fsentinel-s2-l2a-cogs%2F56%2FH%2FLJ%2F2020%2F6%2FS2A_56HLJ_20200614_0_L2A%2FTCI.tif&format=png&tilesize=512&bidx=1&bidx=2&bidx=3',
    leftName: 'S2B (2020-06-19)',
    rightName: 'S2A (2020-06-14)',
    bounds: [[-33.4210, 150.8240], [-32.4204, 151.9737]],
    center: [-32.9283, 151.7817],
    zoom: 10
  },
  {
    id: 'osm-topo',
    name: 'Standard Map vs CartoDB Terrain',
    description: 'Compare standard OpenStreetMap roads with CartoDB Voyager styles for visual reference.',
    leftUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    rightUrl: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    leftName: 'OpenStreetMap Standard',
    rightName: 'CartoDB Voyager',
    center: [-33.8688, 151.2093], // Sydney
    zoom: 12
  },
  {
    id: 'world-imagery',
    name: 'CartoDB Dark Matter vs Light All',
    description: 'High contrast urban infrastructure styling comparisons.',
    leftUrl: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    rightUrl: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    leftName: 'Dark Matter Map',
    rightName: 'Positron Light Map',
    center: [40.7128, -74.0060], // New York
    zoom: 11
  }
];

export const IMAGE_PRESETS: ImagePreset[] = [
  {
    id: 'glacier-retreat',
    name: 'Glacier Retreat (Before & After)',
    description: 'Observe severe ice loss over long periods of time at Stein Glacier, Switzerland.',
    leftUrl: 'https://images.unsplash.com/photo-1549221195-2fc96d5b0be2?auto=format&fit=crop&q=80&w=1200', // Mock representation mapping ice / water
    rightUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1200',
    leftLabel: 'Initial Glacier State',
    rightLabel: 'Current Glacier State'
  },
  {
    id: 'urban-construction',
    name: 'Desert Oasis Transformation (Dubai)',
    description: 'Urban growth and highway development within desert sectors.',
    leftUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&q=80&w=1200',
    rightUrl: 'https://images.unsplash.com/photo-1582672060674-bc2bd808a8b5?auto=format&fit=crop&q=80&w=1200',
    leftLabel: 'Desert Landscape',
    rightLabel: 'Metropolitan Core'
  },
  {
    id: 'seasons',
    name: 'Seasonal Forest Shift',
    description: 'See the rich, sudden difference in canopy color between peak Autumn and cold Winter.',
    leftUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1200',
    rightUrl: 'https://images.unsplash.com/photo-1481277542470-605612bd2d61?auto=format&fit=crop&q=80&w=1200',
    leftLabel: 'Summer Canopy',
    rightLabel: 'Winter Foliage'
  }
];
