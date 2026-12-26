import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Linking, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from './lib/supabase';

type ProductStatus = 'preorder' | 'available' | 'coming_soon' | 'sold_out';
type Product = { id: string; name: string; brand: string; collection: string; price: number | null; status: ProductStatus; launchLabel: string; description: string; image: any; backImage?: any; colors: string[]; sizes: string[]; variantStock?: Record<string, number>; inventoryNote?: string };
type CartItem = { productId: string; name: string; brand: string; price: number; color: string; size: string; quantity: number };
type Tab = 'feed' | 'shop' | 'universe' | 'create' | 'cart' | 'profile';
type Post = { id: string; account: string; handle: string; avatar: any; image: any; caption: string; likes: number; comments: number; productId?: string; time: string };
type PostComment = { id: string; postId: string; author: string; handle: string; body: string; likes: number; time: string; mine?: boolean };

const initialProducts: Product[] = [
  { id: 'camisa-taino', name: 'Camisa Taíno', brand: 'Stalker Clothing', collection: 'Taíno Collection', price: 40, status: 'preorder', launchLabel: 'Preventa · Entrega estimada febrero 2027', description: 'Camisa oversized 100% algodón 230 gsm con logo Taíno en relieve al frente y TAÍNO con coquí en la espalda.', image: require('./assets/brands/camisa-taino-frente.jpg'), backImage: require('./assets/brands/camisa-taino-espalda.jpg'), colors: ['Negro', 'Blanco', 'Azul marino', 'Gris carbón', 'Crema', 'Verde olivo'], sizes: ['S', 'M', 'L', 'XL', '2XL'], variantStock: { 'Negro|2XL': 1, 'Blanco|2XL': 1, 'Gris carbón|2XL': 1, 'Azul marino|2XL': 0, 'Crema|2XL': 0, 'Verde olivo|2XL': 0 }, inventoryNote: '2XL solo en negro, blanco y gris carbón: 1 unidad de cada color.' },
  { id: 'taino-collection', name: 'Taíno Collection', brand: 'Stalker Clothing', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Espacio preparado para los próximos modelos de la colección Taíno.', image: require('./assets/brands/taino-collection.jpg'), colors: [], sizes: [] },
  { id: 'heartless-goat', name: 'Heartless Goat', brand: 'Heartless Goat', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Sección preparada para los modelos de Heartless Goat.', image: require('./assets/brands/heartless-goat.jpg'), colors: [], sizes: [] },
  { id: 'sj-keepmo', name: 'SJ KeepMo', brand: 'SJ KeepMo', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Sección preparada para los modelos de SJ KeepMo.', image: require('./assets/brands/skeepmo.jpg'), colors: [], sizes: [] },
  { id: 'stay', name: 'STAY', brand: 'STAY', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Sección preparada para los modelos de STAY.', image: require('./assets/brands/stay.jpg'), colors: [], sizes: [] },
];

const initialPosts: Post[] = [
  { id: 'post-taino', account: 'Stalker Clothing', handle: '@stalker_clothing_and_desing', avatar: require('./assets/brands/stalker-logo.jpg'), image: require('./assets/brands/camisa-taino-frente.jpg'), caption: 'Camisa Taíno en preventa. Identidad, historia y flow humilde. Entrega estimada febrero 2027.', likes: 128, comments: 3, productId: 'camisa-taino', time: 'Ahora' },
  { id: 'post-collection', account: 'Stalker Clothing', handle: '@stalker_clothing_and_desing', avatar: require('./assets/brands/stalker-logo.jpg'), image: require('./assets/brands/taino-collection.jpg'), caption: 'Taíno Collection sigue creciendo. Cada modelo nuevo se anunciará aquí primero.', likes: 96, comments: 2, productId: 'taino-collection', time: '2 h' },
  { id: 'post-goat', account: 'Heartless Goat', handle: '@heartlessgoat', avatar: require('./assets/brands/heartless-goat.jpg'), image: require('./assets/brands/heartless-goat.jpg'), caption: 'Heartless Goat está preparando su próximo lanzamiento.', likes: 74, comments: 2, productId: 'heartless-goat', time: '5 h' },
  { id: 'post-keepmo', account: 'SJ KeepMo', handle: '@sjkeepmo', avatar: require('./assets/brands/skeepmo.jpg'), image: require('./assets/brands/skeepmo.jpg'), caption: 'KeepMoving the world one step at a time.', likes: 61, comments: 1, productId: 'sj-keepmo', time: 'Ayer' },
];


const universeBrands = [
  { name: 'Stalker Clothing', tag: 'Colección Taíno · Preventa', image: require('./assets/brands/taino-collection.jpg'), aspectRatio: 370 / 275, text: 'Streetwear premium de inspiración anime y urbana. Camisa Taíno en preventa: $40 más tax, tallas S, M, L y XL. Envío a partir del 2 de enero de 2027, entrega estimada en febrero de 2027.' },
  { name: 'Heartless Goat', tag: 'Premium streetwear', image: require('./assets/brands/heartless-goat.jpg'), aspectRatio: 435 / 395, text: 'French Terry 440 GSM, pantalones wide-leg y estampado metálico distressed de alta densidad, con pruebas de encogimiento, color, pilling, costuras y lavado.' },
  { name: 'STAY', tag: 'Marca del universo', image: require('./assets/brands/stay.jpg'), aspectRatio: 357 / 280, text: 'Su corona y su lema, parte de la rotación diaria y del catálogo de la app.' },
  { name: 'SJ KeepMo', tag: 'STALKER × Yuèhān / SJ KeepMo', image: require('./assets/brands/skeepmo.jpg'), aspectRatio: 406 / 395, text: 'La colaboración que une a Stalker Clothing con SJ KeepMo dentro del mismo universo.' },
];

const universeCharacters = ['Jiang Wei', 'Mei Lin', 'Zhang Wei', 'Lin Zhao', 'Chen Feng', 'Director Wang', 'Jiang Liang', 'Yue Han'];

const initialComments: PostComment[] = [
  { id: 'comment-taino-1', postId: 'post-taino', author: 'Stalker Clothing', handle: '@stalker_clothing_and_desing', body: 'Gracias por apoyar la preventa. Envío desde el 2 de enero de 2027 y entrega estimada en febrero.', likes: 18, time: 'Ahora' },
  { id: 'comment-taino-2', postId: 'post-taino', author: 'Familia Stalker', handle: '@familiastalker', body: 'Esa cara taína dorada con borde rojo se ve dura.', likes: 11, time: '12 min' },
  { id: 'comment-taino-3', postId: 'post-taino', author: 'Boricua Flow', handle: '@boricuaflow', body: '¿La 2XL viene en negro?', likes: 4, time: '28 min' },
  { id: 'comment-collection-1', postId: 'post-collection', author: 'Stalker Clothing', handle: '@stalker_clothing_and_desing', body: 'Cada modelo nuevo de Taíno Collection se anunciará aquí primero.', likes: 9, time: '1 h' },
  { id: 'comment-collection-2', postId: 'post-collection', author: 'Familia Stalker', handle: '@familiastalker', body: 'Esperando el próximo lanzamiento.', likes: 6, time: '44 min' },
  { id: 'comment-goat-1', postId: 'post-goat', author: 'Heartless Goat', handle: '@heartlessgoat', body: 'Próximo lanzamiento en preparación.', likes: 7, time: '3 h' },
  { id: 'comment-goat-2', postId: 'post-goat', author: 'Street Flow', handle: '@streetflow', body: 'Ese logo promete.', likes: 3, time: '2 h' },
  { id: 'comment-keepmo-1', postId: 'post-keepmo', author: 'SJ KeepMo', handle: '@sjkeepmo', body: 'KeepMoving the world one step at a time.', likes: 5, time: 'Ayer' },
];

const statusText: Record<ProductStatus, string> = { preorder: 'PREVENTA', available: 'DISPONIBLE', coming_soon: 'PRÓXIMAMENTE', sold_out: 'AGOTADO' };

// Regla de John: copiar y pegar sus imágenes completas, en su proporción
// original, sin recortar para rellenar un marco ni alterar el diseño.
function assetAspectRatio(source: any) {
  try {
    const resolved = Image.resolveAssetSource(source);
    if (resolved?.width && resolved?.height) return resolved.width / resolved.height;
  } catch {}
  return 1;
}

function ExactImage({ source, style }: { source: any; style?: any }) {
  return <Image source={source} style={[style, { aspectRatio: assetAspectRatio(source), resizeMode: 'contain', backgroundColor: '#090909' }]} />;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [brand, setBrand] = useState('Todas');
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('Stalker Clothing');
  const [newPrice, setNewPrice] = useState('');
  const [newCollection, setNewCollection] = useState('Lanzamientos');
  const [newColors, setNewColors] = useState('Negro, Blanco');
  const [newSizes, setNewSizes] = useState('S, M, L, XL');
  const [activeTab, setActiveTab] = useState<Tab>('feed');
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
  const [savedPosts, setSavedPosts] = useState<Record<string, boolean>>({});
  const [following, setFollowing] = useState<Record<string, boolean>>({ 'Stalker Clothing': true });
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [postCaption, setPostCaption] = useState('');
  const [postBrand, setPostBrand] = useState('Stalker Clothing');
  const [comments, setComments] = useState<PostComment[]>(initialComments);
  const [commentsPost, setCommentsPost] = useState<Post | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>({});
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [supabaseStatus, setSupabaseStatus] = useState<'local' | 'conectando' | 'conectado' | 'error'>('local');
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string; displayName: string } | null>(null);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  const brands = useMemo(() => ['Todas', ...Array.from(new Set(products.map((p) => p.brand)))], [products]);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    setSupabaseStatus('conectando');
    (async () => {
      try {
        const [brandsRes, productsRes, variantsRes, postsRes, commentsRes] = await Promise.all([
          supabase.from('brands').select('id,name,slug,handle,logo_url'),
          supabase.from('products').select('id,brand_id,name,slug,description,base_price_cents,status,preorder_delivery_estimate'),
          supabase.from('product_variants').select('product_id,color,size,inventory'),
          supabase.from('posts').select('id,brand_id,product_id,caption,created_at').order('created_at', { ascending: false }),
          supabase.from('post_comments').select('id,post_id,body,created_at').order('created_at', { ascending: true }),
        ]);
        if (cancelled) return;
        if (brandsRes.error || productsRes.error) throw brandsRes.error || productsRes.error;

        const brandById = new Map((brandsRes.data || []).map((b: any) => [b.id, b]));
        const localBySlug = new Map(initialProducts.map((item) => [item.id, item]));
        const variantsByProduct = new Map<string, any[]>();
        for (const variant of variantsRes.data || []) {
          const list = variantsByProduct.get(variant.product_id) || [];
          list.push(variant);
          variantsByProduct.set(variant.product_id, list);
        }

        if ((productsRes.data || []).length) {
          const mapped: Product[] = (productsRes.data || []).map((row: any) => {
            const local = localBySlug.get(row.slug);
            const variants = variantsByProduct.get(row.id) || [];
            const colors = Array.from(new Set(variants.map((v: any) => v.color).filter(Boolean)));
            const sizes = Array.from(new Set(variants.map((v: any) => v.size).filter(Boolean)));
            const variantStock: Record<string, number> = {};
            for (const v of variants) {
              if (v.color && v.size && (v.size === '2XL' || Number(v.inventory) <= 1)) {
                variantStock[`${v.color}|${v.size}`] = Number(v.inventory) || 0;
              }
            }
            return {
              id: row.slug || row.id,
              name: row.name,
              brand: brandById.get(row.brand_id)?.name || local?.brand || 'Stalker Clothing',
              collection: local?.collection || 'Lanzamientos',
              price: row.base_price_cents == null ? null : Number(row.base_price_cents) / 100,
              status: row.status === 'active' ? 'available' : row.status,
              launchLabel: row.preorder_delivery_estimate || local?.launchLabel || 'Próximo lanzamiento',
              description: row.description || local?.description || '',
              image: local?.image || require('./assets/brands/stalker-logo.jpg'),
              backImage: local?.backImage,
              colors: colors.length ? colors : local?.colors || [],
              sizes: sizes.length ? sizes : local?.sizes || [],
              variantStock: Object.keys(variantStock).length ? variantStock : local?.variantStock,
              inventoryNote: local?.inventoryNote,
            };
          });
          // Mantener secciones locales que todavía no estén sembradas en Supabase.
          const slugs = new Set(mapped.map((item) => item.id));
          setProducts([...mapped, ...initialProducts.filter((item) => !slugs.has(item.id))]);
        }

        if (!postsRes.error && (postsRes.data || []).length) {
          const commentCounts = new Map<string, number>();
          for (const comment of commentsRes.data || []) {
            commentCounts.set(comment.post_id, (commentCounts.get(comment.post_id) || 0) + 1);
          }
          const productSlugById = new Map((productsRes.data || []).map((row: any) => [row.id, row.slug]));
          setPosts((postsRes.data || []).map((row: any) => {
            const brand = brandById.get(row.brand_id);
            const local = initialPosts.find((item) => item.account === brand?.name);
            return {
              id: row.id,
              account: brand?.name || 'Stalker Clothing',
              handle: brand?.handle || local?.handle || '@stalker_clothing_and_desing',
              avatar: local?.avatar || require('./assets/brands/stalker-logo.jpg'),
              image: local?.image || require('./assets/brands/stalker-logo.jpg'),
              caption: row.caption || '',
              likes: local?.likes || 0,
              comments: commentCounts.get(row.id) || 0,
              productId: row.product_id ? productSlugById.get(row.product_id) : local?.productId,
              time: 'Supabase',
            };
          }));
          if (!commentsRes.error && (commentsRes.data || []).length) {
            setComments((commentsRes.data || []).map((row: any) => ({
              id: row.id,
              postId: row.post_id,
              author: 'Familia Stalker',
              handle: '@familiastalker',
              body: row.body,
              likes: 0,
              time: 'Supabase',
            })));
          }
        }
        setSupabaseStatus('conectado');
      } catch {
        if (!cancelled) setSupabaseStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!supabase) return;
    const applySession = (session: any) => {
      const user = session?.user;
      setSessionUser(user ? {
        id: user.id,
        email: user.email || '',
        displayName: user.user_metadata?.display_name || (user.email || '').split('@')[0] || 'Familia Stalker',
      } : null);
    };
    supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => applySession(session));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signUp() {
    if (!supabase) { Alert.alert('Sin conexión', 'Supabase no está configurado en esta versión.'); return; }
    if (!authEmail.trim() || authPassword.length < 6) { Alert.alert('Revisa tus datos', 'Escribe tu correo y una contraseña de al menos 6 caracteres.'); return; }
    setAuthBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: authEmail.trim(),
      password: authPassword,
      options: { data: { display_name: authName.trim() || authEmail.trim().split('@')[0] } },
    });
    setAuthBusy(false);
    setAuthPassword('');
    if (error) { Alert.alert('No se pudo crear la cuenta', error.message); return; }
    if (!data.session) Alert.alert('Cuenta creada', 'Te enviamos un correo de confirmación. Confírmalo y luego inicia sesión aquí en Perfil.');
    else Alert.alert('¡Bienvenido a la familia!', 'Tu cuenta STALKER ya está activa.');
  }

  async function signIn() {
    if (!supabase) { Alert.alert('Sin conexión', 'Supabase no está configurado en esta versión.'); return; }
    if (!authEmail.trim() || !authPassword) { Alert.alert('Faltan datos', 'Escribe tu correo y tu contraseña.'); return; }
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
    setAuthBusy(false);
    setAuthPassword('');
    if (error) Alert.alert('No pudiste entrar', 'Revisa tu correo y contraseña. Si acabas de crear la cuenta, confirma primero el correo que te enviamos.');
    else Alert.alert('¡Qué bueno verte!', 'Ya iniciaste sesión en STALKER.');
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    Alert.alert('Sesión cerrada', 'Saliste de tu cuenta. Vuelve cuando quieras, familia.');
  }

  async function startCheckout() {
    if (!cart.length) return;
    if (!sessionUser) {
      setCartOpen(false);
      setActiveTab('profile');
      Alert.alert('Inicia sesión primero', 'Crea tu cuenta o inicia sesión en Perfil pa\' poder pagar de forma segura.');
      return;
    }
    if (!supabase) { Alert.alert('Sin conexión', 'Supabase no está configurado en esta versión.'); return; }
    setCheckoutBusy(true);
    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: { items: cart.map((item) => ({ slug: item.productId, color: item.color, size: item.size, quantity: item.quantity })) },
    });
    setCheckoutBusy(false);
    if (!error && data?.url) {
      await Linking.openURL(data.url);
      return;
    }
    Alert.alert('Pago en activación', 'Tu cuenta y tu carrito ya están listos. El pago real se activa cuando se conecten las llaves de Stripe de STALKER; todavía no se te cobró nada.');
  }

  const visibleProducts = products.filter((p) => (brand === 'Todas' || p.brand === brand) && `${p.name} ${p.brand} ${p.collection}`.toLowerCase().includes(query.trim().toLowerCase()));
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function openProduct(product: Product) {
    setSelected(product);
    setSelectedColor(product.colors[0] || '');
    setSelectedSize(product.sizes[0] || '');
  }

  function variantStock(product: Product, color: string, size: string) {
    return product.variantStock?.[`${color}|${size}`];
  }

  function chooseColor(color: string) {
    setSelectedColor(color);
    if (selected && variantStock(selected, color, selectedSize) === 0) {
      const fallback = selected.sizes.find((size) => variantStock(selected, color, size) !== 0);
      setSelectedSize(fallback || '');
    }
  }

  function addToCart() {
    if (!selected || selected.price == null) return;
    const price = selected.price;
    const stock = variantStock(selected, selectedColor, selectedSize);
    const alreadyInCart = cart.find((item) => item.productId === selected.id && item.color === selectedColor && item.size === selectedSize)?.quantity || 0;
    if (stock != null && alreadyInCart >= stock) {
      Alert.alert('Cantidad máxima', stock === 0 ? 'Esa combinación de color y talla no está disponible.' : `Solo hay ${stock} unidad de ${selectedColor} en talla ${selectedSize}.`);
      return;
    }
    setCart((current) => {
      const existing = current.find((item) => item.productId === selected.id && item.color === selectedColor && item.size === selectedSize);
      if (existing) return current.map((item) => item === existing ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { productId: selected.id, name: selected.name, brand: selected.brand, price, color: selectedColor, size: selectedSize, quantity: 1 }];
    });
    setSelected(null);
    setCartOpen(true);
  }

  function addModel() {
    if (!newName.trim() || !newBrand.trim()) {
      Alert.alert('Falta información', 'Escribe el nombre del modelo y la marca.');
      return;
    }
    const product: Product = {
      id: `${Date.now()}`,
      name: newName.trim(),
      brand: newBrand.trim(),
      collection: newCollection.trim() || 'Lanzamientos',
      price: newPrice ? Number(newPrice) : null,
      status: newPrice ? 'preorder' : 'coming_soon',
      launchLabel: newPrice ? 'Preventa' : 'Próximo lanzamiento',
      description: 'Modelo añadido desde el panel de administración.',
      image: require('./assets/brands/stalker-logo.jpg'),
      colors: newColors.split(',').map((v) => v.trim()).filter(Boolean),
      sizes: newSizes.split(',').map((v) => v.trim()).filter(Boolean),
    };
    setProducts((current) => [product, ...current]);
    setBrand('Todas');
    setNewName('');
    setNewPrice('');
    setAdminOpen(false);
    Alert.alert('Modelo añadido', 'Ya aparece en el catálogo de la app.');
  }

  function togglePostLike(post: Post) {
    const liked = Boolean(likedPosts[post.id]);
    setLikedPosts((current) => ({ ...current, [post.id]: !liked }));
    setPosts((current) => current.map((item) => item.id === post.id ? { ...item, likes: item.likes + (liked ? -1 : 1) } : item));
  }

  function openComments(post: Post) {
    setCommentsPost(post);
    setCommentDraft('');
  }

  async function publishComment() {
    if (!commentsPost || !commentDraft.trim()) return;
    const body = commentDraft.trim();
    const isSupabasePost = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(commentsPost.id);
    let commentId = `comment-${Date.now()}`;
    if (isSupabasePost && sessionUser && supabase) {
      const { data, error } = await supabase
        .from('post_comments')
        .insert({ post_id: commentsPost.id, user_id: sessionUser.id, body })
        .select('id')
        .single();
      if (error) {
        Alert.alert('No se pudo publicar', 'Tu comentario no se guardó en Supabase. Revisa tu conexión e inténtalo otra vez.');
        return;
      }
      if (data?.id) commentId = data.id;
    } else if (isSupabasePost && !sessionUser) {
      Alert.alert('Inicia sesión pa\' comentar', 'Crea tu cuenta o inicia sesión en Perfil pa\' que tu comentario se guarde pa\' toda la familia. Por ahora se queda solo en tu teléfono.');
    }
    const comment: PostComment = {
      id: commentId,
      postId: commentsPost.id,
      author: sessionUser?.displayName || 'Familia Stalker',
      handle: sessionUser ? `@${sessionUser.email.split('@')[0]}` : '@familiastalker',
      body,
      likes: 0,
      time: 'Ahora',
      mine: true,
    };
    setComments((current) => [...current, comment]);
    setPosts((current) => current.map((post) => post.id === commentsPost.id ? { ...post, comments: post.comments + 1 } : post));
    setCommentsPost((current) => current ? { ...current, comments: current.comments + 1 } : current);
    setCommentDraft('');
  }

  function toggleCommentLike(comment: PostComment) {
    const liked = Boolean(likedComments[comment.id]);
    setLikedComments((current) => ({ ...current, [comment.id]: !liked }));
    setComments((current) => current.map((item) => item.id === comment.id ? { ...item, likes: item.likes + (liked ? -1 : 1) } : item));
  }

  function deleteComment(comment: PostComment) {
    setComments((current) => current.filter((item) => item.id !== comment.id));
    setPosts((current) => current.map((post) => post.id === comment.postId ? { ...post, comments: Math.max(0, post.comments - 1) } : post));
    setCommentsPost((current) => current && current.id === comment.postId ? { ...current, comments: Math.max(0, current.comments - 1) } : current);
  }

  function publishPost() {
    if (!postCaption.trim()) {
      Alert.alert('Escribe algo', 'Añade el texto de la publicación.');
      return;
    }
    const brandProduct = products.find((product) => product.brand === postBrand);
    const post: Post = {
      id: `post-${Date.now()}`,
      account: postBrand,
      handle: postBrand === 'Stalker Clothing' ? '@stalker_clothing_and_desing' : `@${postBrand.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
      avatar: brandProduct?.image || require('./assets/brands/stalker-logo.jpg'),
      image: brandProduct?.image || require('./assets/brands/stalker-logo.jpg'),
      caption: postCaption.trim(),
      likes: 0,
      comments: 0,
      productId: brandProduct?.id,
      time: 'Ahora',
    };
    setPosts((current) => [post, ...current]);
    setPostCaption('');
    setCreatePostOpen(false);
    setActiveTab('feed');
  }

  function chooseTab(tab: Tab) {
    if (tab === 'create') {
      setCreatePostOpen(true);
      return;
    }
    if (tab === 'cart') {
      setCartOpen(true);
      return;
    }
    setActiveTab(tab);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>STALKER</Text>
          <Text style={styles.subtitle}>Todas tus marcas. Todos tus lanzamientos.</Text>
        </View>
        <Pressable style={styles.cartButton} onPress={() => setCartOpen(true)}>
          <Text style={styles.cartButtonText}>Carrito · {cartCount}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {activeTab === 'feed' && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
              {brands.filter((item) => item !== 'Todas').map((item) => {
                const storyProduct = products.find((product) => product.brand === item);
                return (
                  <Pressable key={item} style={styles.story} onPress={() => setSelectedBrand(item)}>
                    <View style={styles.storyRing}><Image source={storyProduct?.image} style={styles.storyImage} /></View>
                    <Text style={styles.storyText} numberOfLines={1}>{item}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {posts.map((post) => {
              const product = products.find((item) => item.id === post.productId);
              return (
                <View key={post.id} style={styles.postCard}>
                  <View style={styles.postHeader}>
                    <View style={styles.avatar}><Image source={post.avatar} style={styles.avatarImage} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.postAccount}>{post.account}</Text>
                      <Text style={styles.postHandle}>{post.handle} · {post.time}</Text>
                    </View>
                    <Pressable onPress={() => setFollowing((current) => ({ ...current, [post.account]: !current[post.account] }))} style={[styles.followButton, following[post.account] && styles.followingButton]}>
                      <Text style={following[post.account] ? styles.followingText : styles.followText}>{following[post.account] ? 'Siguiendo' : 'Seguir'}</Text>
                    </Pressable>
                  </View>
                  <Pressable onPress={() => product && openProduct(product)}>
                    <ExactImage source={post.image} style={styles.postImage} />
                  </Pressable>
                  <View style={styles.postActions}>
                    <Pressable onPress={() => togglePostLike(post)}><Text style={styles.postAction}>{likedPosts[post.id] ? '♥' : '♡'} {post.likes}</Text></Pressable>
                    <Pressable onPress={() => openComments(post)}><Text style={styles.postAction}>◯ {post.comments}</Text></Pressable>
                    <Pressable onPress={() => Alert.alert('Compartir', 'El enlace para compartir se activará con el dominio oficial.')}><Text style={styles.postAction}>↗ Compartir</Text></Pressable>
                    <Pressable onPress={() => setSavedPosts((current) => ({ ...current, [post.id]: !current[post.id] }))}><Text style={styles.postAction}>{savedPosts[post.id] ? '▣ Guardado' : '▢ Guardar'}</Text></Pressable>
                  </View>
                  <Text style={styles.postCaption}><Text style={styles.postAccount}>{post.account} </Text>{post.caption}</Text>
                  <Pressable onPress={() => openComments(post)}><Text style={styles.viewComments}>Ver los {post.comments} comentarios</Text></Pressable>
                  {product && (
                    <Pressable style={styles.shopTag} onPress={() => openProduct(product)}>
                      <Text style={styles.shopTagText}>Ver modelo · {product.name}{product.price == null ? '' : ` · $${product.price.toFixed(2)} + tax`}</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </>
        )}


        {activeTab === 'universe' && (
          <>
            <View style={styles.hero}>
              <Image source={require('./assets/brands/skeepmo.jpg')} style={styles.universeHeroImage} />
              <Text style={styles.badge}>EL CENTRO DEL UNIVERSO</Text>
              <Text style={styles.heroTitle}>Universo SJ KeepMo</Text>
              <Text style={styles.universeSlogan}>KeepMoving the world one step at a time</Text>
              <Text style={styles.heroText}>Marca independiente de moda y calzado. Colección A9, con el A9 Red Hare 9 Pro, logos 3D en relieve y empaque premium con dust bags a juego, sin caja convencional.</Text>
            </View>

            <Text style={[styles.sectionTitle, styles.universeHeading]}>Las marcas</Text>
            {universeBrands.map((item) => (
              <Pressable key={item.tag} style={styles.universeCard} onPress={() => setSelectedBrand(item.name)}>
                <Image source={item.image} style={[styles.universeCardImage, { aspectRatio: item.aspectRatio }]} />
                <View style={styles.universeCardBody}>
                  <Text style={styles.badge}>{item.tag.toUpperCase()}</Text>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.description}>{item.text}</Text>
                  <Text style={styles.universeLink}>Ver perfil de la marca →</Text>
                </View>
              </Pressable>
            ))}

            <Text style={[styles.sectionTitle, styles.universeHeading]}>El mundo y los personajes</Text>
            <View style={styles.universePanel}>
              <Text style={styles.badge}>CÓMIC · 4 CAPÍTULOS</Text>
              <Text style={styles.cardTitle}>El Ladrón de Estilo</Text>
              <Text style={styles.description}>Cada personaje se conecta con colecciones y modelos del universo.</Text>
              <View style={styles.options}>
                {universeCharacters.map((name) => (
                  <View key={name} style={styles.option}><Text style={styles.optionText}>{name}</Text></View>
                ))}
              </View>
            </View>
            <View style={styles.universePanel}>
              <Text style={styles.badge}>LIBRO</Text>
              <Text style={styles.cardTitle}>Del Caserío al Éxito</Text>
              <Text style={styles.description}>La historia de John, del barrio al proyecto de vida.</Text>
            </View>
            <View style={styles.universePanel}>
              <Text style={styles.badge}>CANCIÓN</Text>
              <Text style={styles.cardTitle}>De San Juan a Shanghái</Text>
              <Text style={styles.description}>El puente Puerto Rico–China que atraviesa todo el universo: identidad boricua con estética Guochao.</Text>
            </View>

            <Text style={[styles.sectionTitle, styles.universeHeading]}>Lo que viene</Text>
            <View style={styles.universePanel}>
              <Text style={styles.description}>• Fragancias integradas a las marcas y los personajes.</Text>
              <Text style={styles.description}>• Artículos deportivos y más calzado.</Text>
              <Text style={styles.description}>• Entretenimiento: cómic, animación y universos de personajes.</Text>
              <Text style={styles.description}>• Dominio propio y servidores de producción, cuando John decida.</Text>
            </View>
            <Text style={styles.universeFooter}>Flow humilde, lealtad, y la fe primero. Los logos y diseños se reproducen exactos, sin rediseñar.</Text>
          </>
        )}

        {activeTab === 'profile' && (
          <View style={styles.profileCard}>
            <ExactImage source={require('./assets/brands/stalker-logo.jpg')} style={styles.profileImage} />
            <Text style={styles.detailTitle}>STALKER</Text>
            <Text style={styles.postHandle}>@stalker_clothing_and_desing</Text>
            <Text style={styles.description}>Todas tus marcas, modelos y lanzamientos en una sola app.</Text>
            <View style={styles.profileStats}>
              <View style={styles.profileStat}><Text style={styles.profileNumber}>{products.length}</Text><Text style={styles.postHandle}>Modelos</Text></View>
              <View style={styles.profileStat}><Text style={styles.profileNumber}>{posts.length}</Text><Text style={styles.postHandle}>Publicaciones</Text></View>
              <View style={styles.profileStat}><Text style={styles.profileNumber}>{brands.length - 1}</Text><Text style={styles.postHandle}>Marcas</Text></View>
            </View>
            <Text style={styles.label}>Tu cuenta STALKER</Text>
            {sessionUser ? (
              <>
                <Text style={styles.description}>Hola, {sessionUser.displayName}. Sesión activa con {sessionUser.email}.</Text>
                <Pressable style={styles.secondaryButton} onPress={signOut}><Text style={styles.secondaryButtonText}>Cerrar sesión</Text></Pressable>
              </>
            ) : (
              <>
                <Text style={styles.description}>Crea tu cuenta pa' comentar, guardar tus lanzamientos y pagar de forma segura.</Text>
                <TextInput value={authName} onChangeText={setAuthName} style={[styles.input, { marginTop: 14 }]} placeholder="Tu nombre" placeholderTextColor="#777" autoCapitalize="words" />
                <TextInput value={authEmail} onChangeText={setAuthEmail} style={[styles.input, { marginTop: 10 }]} placeholder="Tu correo" placeholderTextColor="#777" autoCapitalize="none" keyboardType="email-address" />
                <TextInput value={authPassword} onChangeText={setAuthPassword} style={[styles.input, { marginTop: 10 }]} placeholder="Tu contraseña" placeholderTextColor="#777" secureTextEntry />
                <Pressable disabled={authBusy} style={[styles.primaryButton, authBusy && styles.disabledButton]} onPress={signIn}><Text style={styles.primaryButtonText}>{authBusy ? 'Un momento...' : 'Iniciar sesión'}</Text></Pressable>
                <Pressable disabled={authBusy} style={[styles.secondaryButton, authBusy && styles.disabledButton]} onPress={signUp}><Text style={styles.secondaryButtonText}>Crear cuenta nueva</Text></Pressable>
              </>
            )}
            <Pressable style={styles.primaryButton} onPress={() => setAdminOpen(true)}><Text style={styles.primaryButtonText}>Añadir modelo</Text></Pressable>
            <Pressable style={styles.secondaryButton} onPress={() => setCreatePostOpen(true)}><Text style={styles.secondaryButtonText}>Crear publicación</Text></Pressable>
            <Text style={styles.label}>Publicaciones de tus marcas</Text>
            <View style={styles.profileGrid}>
              {posts.map((post) => (
                <Pressable key={post.id} style={styles.profileGridItem} onPress={() => setSelectedBrand(post.account)}>
                  <Image source={post.image} style={styles.profileGridImage} />
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Guardadas</Text>
            {posts.filter((post) => savedPosts[post.id]).length === 0 ? (
              <Text style={styles.description}>Todavía no has guardado publicaciones. Toca Guardar en el feed y aparecerán aquí.</Text>
            ) : (
              <View style={styles.profileGrid}>
                {posts.filter((post) => savedPosts[post.id]).map((post) => (
                  <Pressable key={post.id} style={styles.profileGridItem} onPress={() => setSelectedBrand(post.account)}>
                    <Image source={post.image} style={styles.profileGridImage} />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'shop' && (
          <>
        <View style={styles.hero}>
          <ExactImage source={require('./assets/brands/stalker-logo.jpg')} style={styles.heroImage} />
          <Text style={styles.heroTitle}>La casa de tus marcas</Text>
          <Text style={styles.heroText}>Compra, sigue los lanzamientos y descubre cada modelo nuevo desde una sola app.</Text>
        </View>

        <TextInput value={query} onChangeText={setQuery} placeholder="Buscar modelo, marca o colección" placeholderTextColor="#8b8b8b" style={styles.search} />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {brands.map((item) => (
            <Pressable key={item} onPress={() => setBrand(item)} style={[styles.chip, brand === item && styles.chipActive]}>
              <Text style={[styles.chipText, brand === item && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Lanzamientos y modelos</Text>
          <Pressable onPress={() => setAdminOpen(true)}><Text style={styles.adminLink}>+ Añadir modelo</Text></Pressable>
        </View>

        <View style={styles.grid}>
          {visibleProducts.map((product) => (
            <Pressable key={product.id} style={styles.card} onPress={() => openProduct(product)}>
              <ExactImage source={product.image} style={styles.cardImage} />
              <View style={styles.cardBody}>
                <Text style={styles.badge}>{statusText[product.status]}</Text>
                <Text style={styles.cardBrand}>{product.brand}</Text>
                <Text style={styles.cardTitle}>{product.name}</Text>
                <Text style={styles.cardCollection}>{product.collection}</Text>
                <Text style={styles.price}>{product.price == null ? 'Precio pronto' : `$${product.price.toFixed(2)} + tax`}</Text>
              </View>
            </Pressable>
          ))}
        </View>
          </>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {([['feed','⌂','Feed'],['shop','▦','Tienda'],['universe','✦','Universo'],['create','＋','Crear'],['cart','🛒','Carrito'],['profile','◎','Perfil']] as [Tab,string,string][]).map(([tab,icon,label]) => (
          <Pressable key={tab} style={styles.navItem} onPress={() => chooseTab(tab)}>
            <Text style={[styles.navIcon, activeTab === tab && styles.navActive]}>{icon}</Text>
            <Text style={[styles.navLabel, activeTab === tab && styles.navActive]}>{label}{tab === 'cart' && cartCount ? ` · ${cartCount}` : ''}</Text>
          </Pressable>
        ))}
      </View>

      <Modal visible={Boolean(selected)} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setSelected(null)}><Text style={styles.close}>← Volver</Text></Pressable>
            {selected && (
              <>
                <Text style={styles.label}>Frente</Text>
                <ExactImage source={selected.image} style={styles.detailImage} />
                {!!selected.backImage && (
                  <>
                    <Text style={styles.label}>Espalda</Text>
                    <ExactImage source={selected.backImage} style={styles.detailImage} />
                  </>
                )}
                <Text style={styles.badge}>{statusText[selected.status]}</Text>
                <Text style={styles.detailBrand}>{selected.brand}</Text>
                <Text style={styles.detailTitle}>{selected.name}</Text>
                <Text style={styles.launch}>{selected.launchLabel}</Text>
                <Text style={styles.description}>{selected.description}</Text>
                {!!selected.inventoryNote && <Text style={styles.launch}>{selected.inventoryNote}</Text>}
                <Text style={styles.detailPrice}>{selected.price == null ? 'Precio pronto' : `$${selected.price.toFixed(2)} + tax`}</Text>
                {!!selected.colors.length && (
                  <>
                    <Text style={styles.label}>Color</Text>
                    <View style={styles.options}>
                      {selected.colors.map((color) => (
                        <Pressable key={color} onPress={() => chooseColor(color)} style={[styles.option, selectedColor === color && styles.optionActive]}>
                          <Text style={selectedColor === color ? styles.optionTextActive : styles.optionText}>{color}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
                {!!selected.sizes.length && (
                  <>
                    <Text style={styles.label}>Talla</Text>
                    <View style={styles.options}>
                      {selected.sizes.map((size) => {
                        const stock = variantStock(selected, selectedColor, size);
                        const unavailable = stock === 0;
                        return (
                          <Pressable key={size} disabled={unavailable} onPress={() => setSelectedSize(size)} style={[styles.option, selectedSize === size && styles.optionActive, unavailable && styles.optionDisabled]}>
                            <Text style={selectedSize === size ? styles.optionTextActive : styles.optionText}>{size}{stock === 1 ? ' · 1 disp.' : unavailable ? ' · no disp.' : ''}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                )}
                <Pressable disabled={selected.price == null} onPress={addToCart} style={[styles.primaryButton, selected.price == null && styles.disabledButton]}>
                  <Text style={styles.primaryButtonText}>{selected.price == null ? 'Avísame del lanzamiento' : 'Añadir al carrito'}</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={cartOpen} animationType="slide" onRequestClose={() => setCartOpen(false)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setCartOpen(false)}><Text style={styles.close}>← Seguir comprando</Text></Pressable>
            <Text style={styles.detailTitle}>Tu carrito</Text>
            {cart.length === 0 ? <Text style={styles.description}>Todavía no has añadido ningún modelo.</Text> : cart.map((item, index) => (
              <View key={`${item.productId}-${item.color}-${item.size}-${index}`} style={styles.cartRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardCollection}>{item.brand} · {item.color} · Talla {item.size} · Cantidad {item.quantity}</Text>
                </View>
                <Text style={styles.price}>${(item.price * item.quantity).toFixed(2)}</Text>
              </View>
            ))}
            <View style={styles.totalRow}><Text style={styles.cardTitle}>Subtotal</Text><Text style={styles.detailPrice}>${cartTotal.toFixed(2)}</Text></View>
            <Text style={styles.description}>Tax y envío se calculan en el checkout seguro.</Text>
            <Pressable disabled={!cart.length || checkoutBusy} style={[styles.primaryButton, (!cart.length || checkoutBusy) && styles.disabledButton]} onPress={startCheckout}>
              <Text style={styles.primaryButtonText}>{checkoutBusy ? 'Preparando pago seguro...' : 'Pagar de forma segura'}</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={Boolean(selectedBrand)} animationType="slide" onRequestClose={() => setSelectedBrand(null)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setSelectedBrand(null)}><Text style={styles.close}>← Volver al feed</Text></Pressable>
            {selectedBrand && (() => {
              const brandPosts = posts.filter((post) => post.account === selectedBrand);
              const brandProducts = products.filter((product) => product.brand === selectedBrand);
              const cover = brandPosts[0]?.avatar || brandProducts[0]?.image;
              const handle = brandPosts[0]?.handle || `@${selectedBrand.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
              return (
                <>
                  <ExactImage source={cover} style={styles.brandCover} />
                  <Text style={styles.detailTitle}>{selectedBrand}</Text>
                  <Text style={styles.postHandle}>{handle}</Text>
                  <View style={styles.profileStats}>
                    <View style={styles.profileStat}><Text style={styles.profileNumber}>{brandPosts.length}</Text><Text style={styles.postHandle}>Publicaciones</Text></View>
                    <View style={styles.profileStat}><Text style={styles.profileNumber}>{brandProducts.length}</Text><Text style={styles.postHandle}>Modelos</Text></View>
                    <View style={styles.profileStat}><Text style={styles.profileNumber}>{following[selectedBrand] ? 'Sí' : 'No'}</Text><Text style={styles.postHandle}>Siguiendo</Text></View>
                  </View>
                  <Pressable style={styles.primaryButton} onPress={() => setFollowing((current) => ({ ...current, [selectedBrand]: !current[selectedBrand] }))}>
                    <Text style={styles.primaryButtonText}>{following[selectedBrand] ? 'Siguiendo' : 'Seguir marca'}</Text>
                  </Pressable>
                  <Text style={styles.label}>Publicaciones</Text>
                  {brandPosts.length === 0 ? <Text style={styles.description}>Esta marca todavía no tiene publicaciones.</Text> : (
                    <View style={styles.profileGrid}>
                      {brandPosts.map((post) => {
                        const product = products.find((item) => item.id === post.productId);
                        return (
                          <Pressable key={post.id} style={styles.profileGridItem} onPress={() => { setSelectedBrand(null); if (product) openProduct(product); }}>
                            <Image source={post.image} style={styles.profileGridImage} />
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                  <Text style={styles.label}>Modelos de la marca</Text>
                  {brandProducts.map((product) => (
                    <Pressable key={product.id} style={styles.brandProductRow} onPress={() => { setSelectedBrand(null); openProduct(product); }}>
                      <Image source={product.image} style={styles.brandProductImage} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{product.name}</Text>
                        <Text style={styles.cardCollection}>{product.collection} · {product.launchLabel}</Text>
                      </View>
                      <Text style={styles.price}>{product.price == null ? 'Pronto' : `$${product.price.toFixed(2)}`}</Text>
                    </Pressable>
                  ))}
                </>
              );
            })()}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={Boolean(commentsPost)} animationType="slide" onRequestClose={() => setCommentsPost(null)}>
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.commentsHeader}>
            <Pressable onPress={() => setCommentsPost(null)}><Text style={styles.close}>← Volver</Text></Pressable>
            <Text style={styles.commentsTitle}>Comentarios</Text>
            <Text style={styles.postHandle}>{commentsPost?.comments || 0}</Text>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {commentsPost && (
              <>
                <View style={styles.postHeader}>
                  <Image source={commentsPost.avatar} style={styles.avatar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.postAccount}>{commentsPost.account}</Text>
                    <Text style={styles.postHandle}>{commentsPost.handle} · {commentsPost.time}</Text>
                  </View>
                </View>
                <Text style={styles.postCaption}>{commentsPost.caption}</Text>
                <View style={styles.commentsDivider} />
                {comments.filter((comment) => comment.postId === commentsPost.id).length === 0 ? (
                  <Text style={styles.description}>Todavía no hay comentarios. Sé el primero en comentar.</Text>
                ) : comments.filter((comment) => comment.postId === commentsPost.id).map((comment) => (
                  <View key={comment.id} style={styles.commentRow}>
                    <View style={styles.commentAvatar}><Text style={styles.commentAvatarText}>{comment.author.slice(0, 1)}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.commentAuthor}>{comment.author} <Text style={styles.postHandle}>{comment.handle} · {comment.time}</Text></Text>
                      <Text style={styles.commentBody}>{comment.body}</Text>
                      <View style={styles.commentActions}>
                        <Pressable onPress={() => toggleCommentLike(comment)}><Text style={styles.commentAction}>{likedComments[comment.id] ? '♥' : '♡'} {comment.likes}</Text></Pressable>
                        <Pressable onPress={() => setCommentDraft(`${comment.handle} `)}><Text style={styles.commentAction}>Responder</Text></Pressable>
                        {comment.mine && <Pressable onPress={() => deleteComment(comment)}><Text style={styles.deleteComment}>Borrar</Text></Pressable>}
                      </View>
                    </View>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
          <View style={styles.commentComposer}>
            <TextInput value={commentDraft} onChangeText={setCommentDraft} style={styles.commentInput} placeholder="Añade un comentario..." placeholderTextColor="#777" multiline />
            <Pressable disabled={!commentDraft.trim()} onPress={publishComment} style={[styles.commentPublish, !commentDraft.trim() && styles.disabledButton]}>
              <Text style={styles.commentPublishText}>Publicar</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>

      <Modal visible={createPostOpen} animationType="slide" onRequestClose={() => setCreatePostOpen(false)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setCreatePostOpen(false)}><Text style={styles.close}>← Cancelar</Text></Pressable>
            <Text style={styles.detailTitle}>Crear publicación</Text>
            <Text style={styles.description}>Publica un lanzamiento, una foto del modelo o un anuncio para tus seguidores.</Text>
            <Text style={styles.label}>Marca</Text>
            <View style={styles.options}>
              {brands.filter((item) => item !== 'Todas').map((item) => (
                <Pressable key={item} onPress={() => setPostBrand(item)} style={[styles.option, postBrand === item && styles.optionActive]}>
                  <Text style={postBrand === item ? styles.optionTextActive : styles.optionText}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Texto</Text>
            <TextInput value={postCaption} onChangeText={setPostCaption} style={[styles.input, styles.captionInput]} multiline placeholder="Anuncia el próximo lanzamiento..." placeholderTextColor="#777" />
            <Text style={styles.description}>La subida de fotos y videos se conectará al almacenamiento de tu servidor.</Text>
            <Pressable style={styles.primaryButton} onPress={publishPost}><Text style={styles.primaryButtonText}>Publicar en el feed</Text></Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={adminOpen} animationType="slide" onRequestClose={() => setAdminOpen(false)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setAdminOpen(false)}><Text style={styles.close}>← Cancelar</Text></Pressable>
            <Text style={styles.detailTitle}>Añadir un modelo</Text>
            <Text style={styles.description}>Este panel es la base del administrador. En producción guardará el modelo en tu servidor y aparecerá automáticamente para todos los usuarios.</Text>
            <Text style={styles.label}>Nombre del modelo</Text>
            <TextInput value={newName} onChangeText={setNewName} style={styles.input} placeholder="Ej. Hoodie Heartless Goat" placeholderTextColor="#777" />
            <Text style={styles.label}>Marca</Text>
            <TextInput value={newBrand} onChangeText={setNewBrand} style={styles.input} />
            <Text style={styles.label}>Colección</Text>
            <TextInput value={newCollection} onChangeText={setNewCollection} style={styles.input} />
            <Text style={styles.label}>Precio en USD</Text>
            <TextInput value={newPrice} onChangeText={setNewPrice} style={styles.input} keyboardType="decimal-pad" placeholder="30" placeholderTextColor="#777" />
            <Text style={styles.label}>Colores separados por coma</Text>
            <TextInput value={newColors} onChangeText={setNewColors} style={styles.input} />
            <Text style={styles.label}>Tallas separadas por coma</Text>
            <TextInput value={newSizes} onChangeText={setNewSizes} style={styles.input} />
            <Pressable style={styles.primaryButton} onPress={addModel}><Text style={styles.primaryButtonText}>Publicar modelo</Text></Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#090909' },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#262626' },
  logo: { color: '#f5c542', fontSize: 30, fontWeight: '900', letterSpacing: 3 },
  subtitle: { color: '#b8b8b8', marginTop: 2 },
  cartButton: { backgroundColor: '#f5c542', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  cartButtonText: { color: '#111', fontWeight: '800' },
  content: { padding: 20, paddingBottom: 40 },
  hero: { backgroundColor: '#151515', borderRadius: 24, padding: 18, borderWidth: 1, borderColor: '#2b2b2b' },
  heroImage: { width: '100%', borderRadius: 16 },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 16 },
  heroText: { color: '#c9c9c9', fontSize: 16, lineHeight: 23, marginTop: 6 },
  search: { backgroundColor: '#171717', color: '#fff', borderWidth: 1, borderColor: '#303030', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, marginTop: 18, fontSize: 16 },
  chips: { gap: 10, paddingVertical: 16 },
  chip: { borderWidth: 1, borderColor: '#3a3a3a', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  chipActive: { backgroundColor: '#f5c542', borderColor: '#f5c542' },
  chipText: { color: '#eee', fontWeight: '700' },
  chipTextActive: { color: '#111' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  adminLink: { color: '#f5c542', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { width: '48%', backgroundColor: '#151515', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#2b2b2b' },
  cardImage: { width: '100%' },
  cardBody: { padding: 14 },
  badge: { color: '#f5c542', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  cardBrand: { color: '#aaa', marginTop: 8, fontWeight: '700' },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 3 },
  cardCollection: { color: '#9a9a9a', marginTop: 4, lineHeight: 19 },
  price: { color: '#f5c542', fontWeight: '900', marginTop: 10 },
  modalSafe: { flex: 1, backgroundColor: '#090909' },
  modalContent: { padding: 20, paddingBottom: 44 },
  close: { color: '#f5c542', fontWeight: '800', fontSize: 16, marginBottom: 18 },
  detailImage: { width: '100%', borderRadius: 24, marginBottom: 18 },
  detailBrand: { color: '#aaa', fontWeight: '800', marginTop: 8 },
  detailTitle: { color: '#fff', fontSize: 34, fontWeight: '900', marginTop: 4 },
  launch: { color: '#f5c542', fontWeight: '800', marginTop: 8 },
  description: { color: '#c9c9c9', fontSize: 16, lineHeight: 24, marginTop: 12 },
  detailPrice: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 16 },
  label: { color: '#fff', fontWeight: '900', marginTop: 22, marginBottom: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: { borderWidth: 1, borderColor: '#3a3a3a', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  optionActive: { backgroundColor: '#f5c542', borderColor: '#f5c542' },
  optionDisabled: { opacity: 0.35 },
  optionText: { color: '#eee', fontWeight: '700' },
  optionTextActive: { color: '#111', fontWeight: '800' },
  primaryButton: { backgroundColor: '#f5c542', borderRadius: 18, paddingVertical: 17, alignItems: 'center', marginTop: 28 },
  disabledButton: { opacity: 0.45 },
  primaryButtonText: { color: '#111', fontSize: 17, fontWeight: '900' },
  cartRow: { flexDirection: 'row', gap: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#292929' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
  input: { backgroundColor: '#171717', color: '#fff', borderWidth: 1, borderColor: '#303030', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16 },
  stories: { gap: 16, paddingBottom: 18 },
  story: { width: 82, alignItems: 'center' },
  storyRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: '#f5c542', padding: 11, backgroundColor: '#090909', overflow: 'hidden' },
  storyImage: { width: '100%', height: '100%', resizeMode: 'contain' },
  storyText: { color: '#eee', fontSize: 12, fontWeight: '700', marginTop: 7, textAlign: 'center' },
  postCard: { backgroundColor: '#111', borderWidth: 1, borderColor: '#292929', borderRadius: 24, overflow: 'hidden', marginBottom: 22 },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: '#f5c542', backgroundColor: '#090909', padding: 8, overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%', resizeMode: 'contain' },
  postAccount: { color: '#fff', fontWeight: '900' },
  postHandle: { color: '#999', marginTop: 2 },
  followButton: { backgroundColor: '#f5c542', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  followingButton: { backgroundColor: '#262626' },
  followText: { color: '#111', fontWeight: '900' },
  followingText: { color: '#eee', fontWeight: '800' },
  postImage: { width: '100%' },
  postActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, paddingHorizontal: 14, paddingTop: 14 },
  postAction: { color: '#fff', fontSize: 16, fontWeight: '800' },
  postCaption: { color: '#ddd', lineHeight: 22, paddingHorizontal: 14, paddingTop: 10 },
  shopTag: { margin: 14, backgroundColor: '#1d1d1d', borderWidth: 1, borderColor: '#f5c542', borderRadius: 14, padding: 13 },
  shopTagText: { color: '#f5c542', fontWeight: '900', textAlign: 'center' },
  profileCard: { backgroundColor: '#151515', borderWidth: 1, borderColor: '#2b2b2b', borderRadius: 24, padding: 20 },
  profileImage: { width: '100%', borderRadius: 18 },
  profileStats: { flexDirection: 'row', gap: 12, marginTop: 20 },
  profileStat: { flex: 1, backgroundColor: '#1d1d1d', borderRadius: 16, padding: 14, alignItems: 'center' },
  profileNumber: { color: '#f5c542', fontSize: 24, fontWeight: '900' },
  secondaryButton: { borderWidth: 1, borderColor: '#f5c542', borderRadius: 18, paddingVertical: 16, alignItems: 'center', marginTop: 12 },
  secondaryButtonText: { color: '#f5c542', fontSize: 16, fontWeight: '900' },
  bottomNav: { flexDirection: 'row', backgroundColor: '#101010', borderTopWidth: 1, borderTopColor: '#292929', paddingTop: 9, paddingBottom: 12 },
  navItem: { flex: 1, alignItems: 'center', gap: 2 },
  navIcon: { color: '#aaa', fontSize: 22, fontWeight: '900' },
  navLabel: { color: '#aaa', fontSize: 11, fontWeight: '800' },
  navActive: { color: '#f5c542' },
  captionInput: { minHeight: 130, textAlignVertical: 'top' },
  profileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  profileGridItem: { width: '32%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: '#090909' },
  profileGridImage: { width: '100%', height: '100%', resizeMode: 'contain' },
  brandCover: { width: '100%', borderRadius: 24, marginBottom: 16 },
  brandProductRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#151515', borderWidth: 1, borderColor: '#2b2b2b', borderRadius: 18, padding: 12, marginBottom: 12 },
  universeSlogan: { color: '#f5c542', fontSize: 18, fontWeight: '900', marginTop: 8, lineHeight: 25 },
  // Imagen exacta de John, completa: proporción original 406×395 y contain, sin recorte.
  universeHeroImage: { width: '100%', aspectRatio: 406 / 395, borderRadius: 16, resizeMode: 'contain', backgroundColor: '#090909' },
  universeHeading: { marginTop: 28, marginBottom: 14 },
  universeCard: { backgroundColor: '#151515', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#2b2b2b', marginBottom: 18 },
  // Cada imagen con su proporción original y contain: se pega completa, sin recortar ni alterar.
  universeCardImage: { width: '100%', resizeMode: 'contain', backgroundColor: '#090909' },
  universeCardBody: { padding: 18 },
  universeLink: { color: '#f5c542', fontWeight: '900', marginTop: 14 },
  universePanel: { backgroundColor: '#151515', borderWidth: 1, borderColor: '#2b2b2b', borderRadius: 24, padding: 18, marginBottom: 14 },
  universeFooter: { color: '#b8b8b8', lineHeight: 22, marginTop: 10, textAlign: 'center' },
  brandProductImage: { width: 72, height: 72, borderRadius: 14, resizeMode: 'contain', backgroundColor: '#090909' },
  viewComments: { color: '#999', fontWeight: '700', paddingHorizontal: 14, paddingTop: 8 },
  commentsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#262626' },
  commentsTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
  commentsDivider: { height: 1, backgroundColor: '#292929', marginVertical: 18 },
  commentRow: { flexDirection: 'row', gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#202020' },
  commentAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#262626', borderWidth: 2, borderColor: '#f5c542', alignItems: 'center', justifyContent: 'center' },
  commentAvatarText: { color: '#f5c542', fontWeight: '900', fontSize: 18 },
  commentAuthor: { color: '#fff', fontWeight: '900', lineHeight: 20 },
  commentBody: { color: '#ddd', lineHeight: 22, marginTop: 3 },
  commentActions: { flexDirection: 'row', gap: 18, marginTop: 8 },
  commentAction: { color: '#aaa', fontWeight: '800', fontSize: 13 },
  deleteComment: { color: '#ff6b6b', fontWeight: '800', fontSize: 13 },
  commentComposer: { flexDirection: 'row', gap: 10, alignItems: 'flex-end', padding: 14, borderTopWidth: 1, borderTopColor: '#292929', backgroundColor: '#101010' },
  commentInput: { flex: 1, maxHeight: 110, backgroundColor: '#1b1b1b', color: '#fff', borderWidth: 1, borderColor: '#333', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  commentPublish: { backgroundColor: '#f5c542', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 13 },
  commentPublishText: { color: '#111', fontWeight: '900' },
});
