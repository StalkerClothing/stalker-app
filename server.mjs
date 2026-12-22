import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, 'public');
const dataDir = path.join(__dirname, 'data');
const productsFile = path.join(dataDir, 'products.json');
const ordersFile = path.join(dataDir, 'orders.json');
const postsFile = path.join(dataDir, 'posts.json');
const commentsFile = path.join(dataDir, 'comments.json');
const port = Number(process.env.PORT || 4173);

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 2) + '\n');
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function slugify(value) {
  return String(value || 'modelo')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'modelo';
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, app: 'STALKER', version: '0.1.0' });
    }

    if (url.pathname === '/api/products' && req.method === 'GET') {
      const products = await readJson(productsFile, []);
      return sendJson(res, 200, { products });
    }

    if (url.pathname === '/api/products' && req.method === 'POST') {
      const body = await readBody(req);
      if (!body.name || !body.brand) {
        return sendJson(res, 400, { error: 'Falta el nombre del modelo o la marca.' });
      }
      const products = await readJson(productsFile, []);
      const baseId = slugify(`${body.brand}-${body.name}`);
      let id = baseId;
      let counter = 2;
      while (products.some((p) => p.id === id)) id = `${baseId}-${counter++}`;
      const product = {
        id,
        name: String(body.name).trim(),
        brand: String(body.brand).trim(),
        collection: String(body.collection || 'Lanzamientos').trim(),
        price: body.price === '' || body.price == null ? null : Number(body.price),
        currency: 'USD',
        status: body.status || 'coming_soon',
        launchLabel: String(body.launchLabel || 'Próximo lanzamiento').trim(),
        description: String(body.description || '').trim(),
        images: body.image ? [String(body.image).trim()] : ['/assets/stalker-logo.jpg'],
        colors: Array.isArray(body.colors) ? body.colors : String(body.colors || '').split(',').map((s) => s.trim()).filter(Boolean),
        sizes: Array.isArray(body.sizes) ? body.sizes : String(body.sizes || '').split(',').map((s) => s.trim()).filter(Boolean),
        inventory: Number(body.inventory || 0),
        featured: Boolean(body.featured)
      };
      products.unshift(product);
      await writeJson(productsFile, products);
      return sendJson(res, 201, { product });
    }

    if (url.pathname === '/api/posts' && req.method === 'GET') {
      const posts = await readJson(postsFile, []);
      return sendJson(res, 200, { posts });
    }

    if (url.pathname === '/api/posts' && req.method === 'POST') {
      const body = await readBody(req);
      if (!body.account || !body.caption) {
        return sendJson(res, 400, { error: 'Falta la cuenta o el texto de la publicación.' });
      }
      const posts = await readJson(postsFile, []);
      const post = {
        id: `post-${Date.now()}`,
        account: String(body.account).trim(),
        handle: String(body.handle || '').trim(),
        image: String(body.image || '/assets/stalker-logo.jpg').trim(),
        caption: String(body.caption).trim(),
        likes: 0,
        comments: 0,
        productId: body.productId || null,
        createdAt: new Date().toISOString()
      };
      posts.unshift(post);
      await writeJson(postsFile, posts);
      return sendJson(res, 201, { post });
    }

    const likeMatch = url.pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
    if (likeMatch && req.method === 'POST') {
      const posts = await readJson(postsFile, []);
      const post = posts.find((item) => item.id === decodeURIComponent(likeMatch[1]));
      if (!post) return sendJson(res, 404, { error: 'Publicación no encontrada.' });
      post.likes = Number(post.likes || 0) + 1;
      await writeJson(postsFile, posts);
      return sendJson(res, 200, { post });
    }

    const commentsMatch = url.pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
    if (commentsMatch && req.method === 'GET') {
      const postId = decodeURIComponent(commentsMatch[1]);
      const posts = await readJson(postsFile, []);
      if (!posts.some((post) => post.id === postId)) return sendJson(res, 404, { error: 'Publicación no encontrada.' });
      const comments = (await readJson(commentsFile, [])).filter((comment) => comment.postId === postId);
      return sendJson(res, 200, { comments });
    }

    if (commentsMatch && req.method === 'POST') {
      const postId = decodeURIComponent(commentsMatch[1]);
      const body = await readBody(req);
      const text = String(body.body || '').trim();
      if (!text) return sendJson(res, 400, { error: 'Escribe un comentario.' });
      if (text.length > 500) return sendJson(res, 400, { error: 'El comentario no puede pasar de 500 caracteres.' });
      const posts = await readJson(postsFile, []);
      const post = posts.find((item) => item.id === postId);
      if (!post) return sendJson(res, 404, { error: 'Publicación no encontrada.' });
      const comments = await readJson(commentsFile, []);
      const comment = {
        id: `comment-${Date.now()}`,
        postId,
        author: String(body.author || 'John D. Colon').trim(),
        handle: String(body.handle || '@stalker_clothing_and_desing').trim(),
        body: text,
        likes: 0,
        createdAt: new Date().toISOString()
      };
      comments.push(comment);
      post.comments = Number(post.comments || 0) + 1;
      await writeJson(commentsFile, comments);
      await writeJson(postsFile, posts);
      return sendJson(res, 201, { comment, commentsCount: post.comments });
    }

    const commentLikeMatch = url.pathname.match(/^\/api\/comments\/([^/]+)\/like$/);
    if (commentLikeMatch && req.method === 'POST') {
      const comments = await readJson(commentsFile, []);
      const comment = comments.find((item) => item.id === decodeURIComponent(commentLikeMatch[1]));
      if (!comment) return sendJson(res, 404, { error: 'Comentario no encontrado.' });
      comment.likes = Number(comment.likes || 0) + 1;
      await writeJson(commentsFile, comments);
      return sendJson(res, 200, { comment });
    }

    const commentMatch = url.pathname.match(/^\/api\/comments\/([^/]+)$/);
    if (commentMatch && req.method === 'DELETE') {
      const commentId = decodeURIComponent(commentMatch[1]);
      const comments = await readJson(commentsFile, []);
      const comment = comments.find((item) => item.id === commentId);
      if (!comment) return sendJson(res, 404, { error: 'Comentario no encontrado.' });
      const posts = await readJson(postsFile, []);
      const post = posts.find((item) => item.id === comment.postId);
      if (post) post.comments = Math.max(0, Number(post.comments || 0) - 1);
      await writeJson(commentsFile, comments.filter((item) => item.id !== commentId));
      await writeJson(postsFile, posts);
      return sendJson(res, 200, { deleted: true, commentsCount: post?.comments || 0 });
    }

    if (url.pathname === '/api/orders' && req.method === 'POST') {
      const body = await readBody(req);
      if (!Array.isArray(body.items) || body.items.length === 0) {
        return sendJson(res, 400, { error: 'El carrito está vacío.' });
      }
      const products = await readJson(productsFile, []);
      for (const item of body.items) {
        const product = products.find((p) => p.id === item.productId);
        const stock = product?.variantStock?.[`${item.color}|${item.size}`];
        if (stock != null && Number(item.quantity || 1) > stock) {
          return sendJson(res, 409, { error: stock === 0 ? `No hay ${item.color} en talla ${item.size}.` : `Solo hay ${stock} unidad de ${item.color} en talla ${item.size}.` });
        }
      }
      const orders = await readJson(ordersFile, []);
      const order = {
        id: `STK-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        createdAt: new Date().toISOString(),
        status: 'pending_payment',
        customer: body.customer || {},
        items: body.items,
        subtotal: Number(body.subtotal || 0),
        currency: 'USD'
      };
      orders.unshift(order);
      await writeJson(ordersFile, orders);
      return sendJson(res, 201, { order });
    }

    const requested = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = path.normalize(path.join(publicDir, requested));
    if (!filePath.startsWith(publicDir) || !existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    return res.end(await readFile(filePath));
  } catch (error) {
    console.error(error);
    return sendJson(res, 500, { error: 'Error interno del servidor.' });
  }
});

server.listen(port, () => {
  console.log(`STALKER app corriendo en http://localhost:${port}`);
});
