// Sorts each visitor into: a likely real person, a bot or server, or you (the owner).
// Most "visitors" to a new site are scanners and SEO tools running on cloud servers,
// so the dashboard counts real people separately.

// Networks that belong to cloud servers, hosting companies, VPNs or security scanners.
// A real business owner almost never browses from one of these.
const HOSTING = /digitalocean|digital ocean|google llc|google cloud|alibaba|tencent|amazon|aws|microsoft|azure|ovh|hetzner|contabo|linode|akamai|vultr|choopa|m247|code200|fine group|subnet digital|netcup|ucloud|palo alto|oracle|leaseweb|datacamp|cdn77|scaleway|colocrossing|hostinger|ionos|zenlayer|aceville|collyer quay|censys|shodan|hurricane electric|g-core|gcore|psychz|quadranet|servers|hosting|datacenter|data center|vps|dedicated|cloudflare|fastly|baidu|yandex|huawei cloud|kamatera|hostwinds|interserver|tzulo|cogent|level 3|hostroyale|web2objects|oculus networks|singularity telecom|aviation re llc|netlen|syn ltd|proxy|residential ip|iproyal|brightdata|bright data|oxylabs|smartproxy|packethub|datapacket|tier\.net|clouvider|ipxo|cyber assets|stark industries|aeza|pfcloud|private layer|custodiandc|custodian dc|feo prest|aviationai/i;

const MOBILE = /mobile|wireless|cellular|lte|t-mobile|verizon|at&t mobility|vodafone|jio|airtel|telkomsel|smart communications|globe telecom|zong|jazz|telenor|ufone|rogers|bell mobility|telus|optus|telstra|ee limited|three/i;

export function networkType(org) {
  if (!org) return 'Unknown network';
  if (HOSTING.test(org)) return 'Cloud server / VPN';
  if (MOBILE.test(org)) return 'Mobile network';
  return 'Home or office internet';
}

// v: { country, org, browser, os, js, wd, pages, secs }
export function classify(v) {
  if (v.country === 'PK') return { type: 'you', label: 'You', reason: 'Visit from Pakistan: almost certainly you or someone testing the site.' };
  if (v.wd) return { type: 'bot', label: 'Bot', reason: 'The browser reported it is automated (a script, not a person).' };
  if (v.org && HOSTING.test(v.org)) return { type: 'bot', label: 'Bot / server', reason: 'Came from a cloud server, VPN or scanner network (' + v.org + '), not a home, office or phone connection.' };
  if (v.browser === 'Other' && v.os === 'Other') return { type: 'bot', label: 'Bot', reason: 'Unknown browser and system: usually a script.' };
  if (v.js) return { type: 'person', label: 'Person', reason: 'Real browser on a home, office or phone network, and the page fully loaded in it.' };
  return { type: 'unverified', label: 'Unverified', reason: "Home, office or phone network, but the page didn't report back (it may have closed instantly, or it's a visit from before this check existed)." };
}

export function isReal(type) {
  return type === 'person' || type === 'unverified';
}
