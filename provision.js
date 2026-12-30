import crypto from 'node:crypto';
import config from './config.js';

const pass = () => 'Rx' + crypto.randomBytes(9).toString('base64url') + '7';

async function api(url, token, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(url, {
    method, body: body && JSON.stringify(body),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}

export async function buatPanel(order, paket) {
  const c = config.pterodactyl;
  const domain = c.domain.replace(/\/+$/, '');
  const ptero = (path, body, method) => api(`${domain}/api/application${path}`, c.apikey, body, method);
  const egg = (await ptero(`/nests/${c.nestId}/eggs/${c.eggId}?include=variables`)).attributes;
  const environment = Object.fromEntries(egg.relationships.variables.data.map((v) => [v.attributes.env_variable, v.attributes.default_value]));

  const found = await ptero(`/users?filter[email]=${encodeURIComponent(order.email)}`);
  let user = found.data.find((u) => u.attributes.email.toLowerCase() === order.email)?.attributes;
  let password;
  if (!user) {
    password = pass();
    const username = 'rx' + order.code.slice(0, 10);
    user = (await ptero('/users', { email: order.email, username, first_name: username, last_name: 'rixz', password })).attributes;
  }
  try {
    await ptero('/servers', {
      name: `${paket.nama} ${order.code.slice(0, 6)}`, user: user.id, egg: c.eggId,
      docker_image: egg.docker_image, startup: egg.startup, environment,
      limits: { memory: paket.ram, swap: 0, disk: paket.disk, io: 500, cpu: paket.cpu },
      feature_limits: { databases: 1, backups: 1, allocations: 1 },
      deploy: { locations: [c.locationId], dedicated_ip: false, port_range: [] },
    });
  } catch (e) {
    if (password) await ptero(`/users/${user.id}`, undefined, 'DELETE').catch(() => {});
    throw e;
  }
  return `Login: ${domain}\nUsername: ${user.username}\nPassword: ${password || '(pakai password panel kamu yang lama)'}`;
}

export async function buatVps(order, paket) {
  const { apikey, region, image } = config.vps;
  const password = pass();
  const user_data = `#!/bin/bash
echo 'root:${password}' | chpasswd
chage -d "$(date +%F)" root
printf 'PermitRootLogin yes\\nPasswordAuthentication yes\\n' > /etc/ssh/sshd_config.d/00-rixz.conf
systemctl restart ssh
`;
  const { droplet } = await api('https://api.digitalocean.com/v2/droplets', apikey,
    { name: 'rixz-' + order.code.slice(0, 8), region, size: paket.size, image, user_data });
  return `ID:${droplet.id}\nUser: root\nPassword: ${password}`;
}

export async function vpsInfo(delivery = '') {
  const id = delivery?.match(/^ID:(\d+)/)?.[1];
  if (!id) return delivery;
  try {
    const { droplet } = await api(`https://api.digitalocean.com/v2/droplets/${id}`, config.vps.apikey);
    const ip = droplet.networks.v4.find((n) => n.type === 'public')?.ip_address;
    return `IP: ${ip || 'sedang dibuat, perbarui 1-2 menit lagi'}\n${delivery.replace(/^ID:\d+\n/, '')}`;
  } catch {
    return 'IP belum bisa diambil, coba perbarui lagi.\n' + delivery;
  }
}
