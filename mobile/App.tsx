import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Linking, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from './lib/supabase';

// STALKER — boutique editorial premium, siguiendo el diseño de la app de John.
// Sin feed social, sin pestañas: una sola página de tienda.

type ProductStatus = 'preorder' | 'available' | 'coming_soon' | 'sold_out';
type Product = { id: string; name: string; brand: string; collection: string; price: number | null; status: ProductStatus; launchLabel: string; description: string; image: any; backImage?: any; colors: string[]; sizes: string[]; variantStock?: Record<string, number>; inventoryNote?: string };
type CartItem = { productId: string; name: string; brand: string; price: number; color: string; size: string; quantity: number };

const IMG = {
  logo: require('./assets/brands/stalker-logo.jpg'),
  tainoFront: require('./assets/brands/camisa-taino-frente.jpg'),
  tainoBack: require('./assets/brands/camisa-taino-espalda.jpg'),
  tainoCollection: require('./assets/brands/taino-collection.jpg'),
  goat: require('./assets/brands/heartless-goat.jpg'),
  keepmo: require('./assets/brands/skeepmo.jpg'),
  stay: require('./assets/brands/stay.jpg'),
};

const initialProducts: Product[] = [
  { id: 'camisa-taino', name: 'Camisa Taíno', brand: 'Stalker Clothing', collection: 'Taíno Collection', price: 40, status: 'preorder', launchLabel: 'Preventa · Entrega estimada febrero 2027', description: 'Camisa oversized 100% algodón 230 gsm con logo Taíno en relieve al frente y TAÍNO con coquí en la espalda. Preventa: $40 más tax, envío desde el 2 de enero de 2027.', image: IMG.tainoFront, backImage: IMG.tainoBack, colors: ['Negro', 'Blanco', 'Azul marino', 'Gris carbón', 'Crema', 'Verde olivo'], sizes: ['S', 'M', 'L', 'XL', '2XL'], variantStock: { 'Negro|2XL': 1, 'Blanco|2XL': 1, 'Gris carbón|2XL': 1, 'Azul marino|2XL': 0, 'Crema|2XL': 0, 'Verde olivo|2XL': 0 }, inventoryNote: '2XL solo en negro, blanco y gris carbón: 1 unidad de cada color.' },
  { id: 'taino-collection', name: 'Taíno Collection', brand: 'Stalker Clothing', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Los próximos modelos de la colección Taíno.', image: IMG.tainoCollection, colors: [], sizes: [] },
  { id: 'sj-keepmo', name: 'SJ KeepMo', brand: 'SJ KeepMo', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'KeepMoving the world one step at a time.', image: IMG.keepmo, colors: [], sizes: [] },
  { id: 'heartless-goat', name: 'Heartless Goat', brand: 'Heartless Goat', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Premium streetwear.', image: IMG.goat, colors: [], sizes: [] },
  { id: 'stay', name: 'STAY', brand: 'STAY', collection: 'Próximos lanzamientos', price: null, status: 'coming_soon', launchLabel: 'Próximo lanzamiento', description: 'Próximos lanzamientos.', image: IMG.stay, colors: [], sizes: [] },
];

const carousel = [
  { image: IMG.tainoFront, label: 'TAÍNO COLLECTION' },
  { image: IMG.logo, label: 'STALKER' },
  { image: IMG.keepmo, label: 'SJ KEEPMO' },
  { image: IMG.goat, label: 'HEARTLESS GOAT' },
  { image: IMG.stay, label: 'STAY' },
  { image: IMG.tainoCollection, label: 'GUARDIANES DE BORIKÉN' },
];

const brandIndex = [
  { num: '01', name: 'STALKER', image: IMG.logo, filter: 'STALKER' },
  { num: '02', name: 'SJ KeepMo', image: IMG.keepmo, filter: 'SJ KeepMo' },
  { num: '03', name: 'Heartless Goat', image: IMG.goat, filter: 'Heartless Goat' },
  { num: '04', name: 'STAY', image: IMG.stay, filter: 'STAY' },
  { num: '05', name: 'TAÍNO', image: IMG.tainoCollection, filter: 'STALKER' },
];

const stories = [
  { eyebrow: 'TAÍNO COLLECTION', title: 'Guardianes de Borikén', image: IMG.tainoCollection, body: 'La herencia taína de Puerto Rico llevada al streetwear premium: el rostro, el coquí y la historia de Borikén en cada pieza.' },
  { eyebrow: 'SJ KEEPMO · STALKER · STAY', title: 'Yuèhān · El ladrón de los estilos', image: IMG.keepmo, body: 'El universo STALKER crece: SJ KeepMo, STAY y Heartless Goat junto a Stalker Clothing, una sola casa de marcas.' },
];

const designRail = [
  { name: 'Logo STALKER', brand: 'STALKER', image: IMG.logo },
  { name: 'Camisa Taíno', brand: 'TAÍNO', image: IMG.tainoFront },
  { name: 'Taíno Collection', brand: 'TAÍNO', image: IMG.tainoCollection },
  { name: 'SJ KeepMo', brand: 'SJ KEEPMO', image: IMG.keepmo },
  { name: 'Heartless Goat', brand: 'HEARTLESS GOAT', image: IMG.goat },
  { name: 'STAY', brand: 'STAY', image: IMG.stay },
];

const filters = ['Todo', 'STALKER', 'SJ KeepMo', 'Heartless Goat', 'STAY'];
const statusText: Record<ProductStatus, string> = { preorder: 'PREVENTA', available: 'DISPONIBLE', coming_soon: 'PRÓXIMAMENTE', sold_out: 'AGOTADO' };

function assetAspectRatio(source: any) {
  try {
    const resolved = Image.resolveAssetSource(source);
    if (resolved?.width && resolved?.height) return resolved.width / resolved.height;
  } catch {}
  return 1;
}

// Imágenes exactas de John: completas, en su proporción, sin recorte.
function ExactImage({ source, style }: { source: any; style?: any }) {
  return <Image source={source} style={[style, { aspectRatio: assetAspectRatio(source), resizeMode: 'contain' }]} />;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [filter, setFilter] = useState('Todo');
  const [slide, setSlide] = useState(0);
  const [story, setStory] = useState<(typeof stories)[0] | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [probadorOpen, setProbadorOpen] = useState(false);
  const [customGarment, setCustomGarment] = useState('Camiseta oversized');
  const [customColor, setCustomColor] = useState('Negro');
  const [customSize, setCustomSize] = useState('M');
  const [customDesign, setCustomDesign] = useState(0);
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string; displayName: string } | null>(null);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const scrollRef = useRef<any>(null);
  const designsY = useRef(0);

  // Catálogo real desde Supabase, con respaldo local.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      try {
        const [brandsRes, productsRes, variantsRes] = await Promise.all([
          supabase.from('brands').select('id,name,slug,handle,logo_url'),
          supabase.from('products').select('id,brand_id,name,slug,description,base_price_cents,status,preorder_delivery_estimate'),
          supabase.from('product_variants').select('product_id,color,size,inventory'),
        ]);
        if (cancelled || brandsRes.error || productsRes.error) return;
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
              if (v.color && v.size && v.size === '2XL') variantStock[`${v.color}|${v.size}`] = Number(v.inventory) || 0;
            }
            const brandName = brandById.get(row.brand_id)?.name;
            return {
              id: row.slug || row.id,
              name: row.name,
              brand: local?.brand || (brandName === 'STALKER' ? 'Stalker Clothing' : brandName) || 'Stalker Clothing',
              collection: local?.collection || 'Lanzamientos',
              price: row.base_price_cents == null ? null : Number(row.base_price_cents) / 100,
              status: row.status === 'active' ? 'available' : row.status,
              launchLabel: row.preorder_delivery_estimate ? `Preventa · Entrega estimada ${row.preorder_delivery_estimate}` : local?.launchLabel || 'Próximo lanzamiento',
              description: local?.description || row.description || '',
              image: local?.image || IMG.logo,
              backImage: local?.backImage,
              colors: colors.length ? colors : local?.colors || [],
              sizes: sizes.length ? sizes : local?.sizes || [],
              variantStock: Object.keys(variantStock).length ? { ...(local?.variantStock || {}), ...variantStock } : local?.variantStock,
              inventoryNote: local?.inventoryNote,
            };
          });
          const slugs = new Set(mapped.map((item) => item.id));
          setProducts([...mapped, ...initialProducts.filter((item) => !slugs.has(item.id))]);
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const applySession = (session: any) => {
      const user = session?.user;
      setSessionUser(user ? { id: user.id, email: user.email || '', displayName: user.user_metadata?.display_name || (user.email || '').split('@')[0] || 'Familia Stalker' } : null);
    };
    supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => applySession(session));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signUp() {
    if (!supabase) { Alert.alert('Sin conexión', 'Supabase no está configurado en esta versión.'); return; }
    if (!authEmail.trim() || authPassword.length < 6) { Alert.alert('Revisa tus datos', 'Escribe tu correo y una contraseña de al menos 6 caracteres.'); return; }
    setAuthBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { data: { display_name: authName.trim() || authEmail.trim().split('@')[0] } } });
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
      setBagOpen(false);
      setProfileOpen(true);
      Alert.alert('Inicia sesión primero', 'Crea tu cuenta o inicia sesión en Perfil pa\' poder pagar de forma segura.');
      return;
    }
    if (!supabase) { Alert.alert('Sin conexión', 'Supabase no está configurado en esta versión.'); return; }
    setCheckoutBusy(true);
    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: { items: cart.map((item) => ({ slug: item.productId, color: item.color, size: item.size, quantity: item.quantity })) },
    });
    setCheckoutBusy(false);
    if (!error && data?.url) { await Linking.openURL(data.url); return; }
    Alert.alert('Pago en activación', 'Tu cuenta y tu bolsa ya están listas. El pago real se activa cuando se conecten las llaves de Stripe de STALKER; todavía no se te cobró nada.');
  }

  const visibleProducts = useMemo(() => products.filter((p) => {
    if (filter === 'Todo') return true;
    if (filter === 'STALKER') return p.brand === 'Stalker Clothing';
    return p.brand === filter;
  }), [products, filter]);
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const taino = products.find((p) => p.id === 'camisa-taino') || initialProducts[0];

  function openProduct(product: Product) {
    setSelected(product);
    setSelectedColor(product.colors[0] || '');
    setSelectedSize(product.sizes.find((s) => s !== '2XL') || product.sizes[0] || '');
  }

  function stockOf(product: Product, color: string, size: string) {
    return product.variantStock?.[`${color}|${size}`];
  }

  function addItem(item: CartItem) {
    setCart((current) => {
      const existing = current.find((c) => c.productId === item.productId && c.color === item.color && c.size === item.size && c.name === item.name);
      if (existing) return current.map((c) => c === existing ? { ...c, quantity: c.quantity + item.quantity } : c);
      return [...current, item];
    });
  }

  function addToBag() {
    if (!selected || selected.price == null) return;
    const stock = stockOf(selected, selectedColor, selectedSize);
    const already = cart.find((item) => item.productId === selected.id && item.color === selectedColor && item.size === selectedSize)?.quantity || 0;
    if (stock != null && already >= stock) {
      Alert.alert('Cantidad máxima', stock === 0 ? 'Esa combinación de color y talla no está disponible.' : `Solo hay ${stock} unidad de ${selectedColor} en talla ${selectedSize}.`);
      return;
    }
    addItem({ productId: selected.id, name: selected.name, brand: selected.brand, price: selected.price, color: selectedColor, size: selectedSize, quantity: 1 });
    setSelected(null);
    setBagOpen(true);
  }

  function addCustomToBag() {
    addItem({ productId: 'camisa-taino', name: `${customGarment} · ${designRail[customDesign].name}`, brand: 'Stalker Clothing', price: 40, color: customColor, size: customSize, quantity: 1 });
    setPersonalizeOpen(false);
    setProbadorOpen(false);
    setBagOpen(true);
  }

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      {/* Header fijo */}
      <View style={styles.header}>
        <ExactImage source={IMG.logo} style={styles.headerLogo} />
        <View style={styles.headerRight}>
          <View style={styles.langPill}><Text style={styles.langText}>ES</Text></View>
          <Pressable onPress={() => setProfileOpen(true)}><Text style={styles.headerLink}>Perfil</Text></Pressable>
          <Pressable onPress={() => setBagOpen(true)}><Text style={styles.headerLink}>Mi bolsa{cartCount ? ` (${cartCount})` : ''}</Text></Pressable>
        </View>
      </View>

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Hero */}
        <Text style={styles.eyebrow}>MODA URBANA DE PUERTO RICO</Text>
        <ExactImage source={IMG.logo} style={styles.heroLogo} />
        <View style={styles.heroButtons}>
          <Pressable style={styles.btnCream} onPress={() => scrollRef.current?.scrollTo({ y: designsY.current, animated: true })}>
            <Text style={styles.btnCreamText}>EXPLORAR</Text>
          </Pressable>
          <Pressable style={styles.btnOutline} onPress={() => setProbadorOpen(true)}>
            <Text style={styles.btnOutlineText}>PROBADOR</Text>
          </Pressable>
        </View>

        {/* Carrusel */}
        <View style={styles.carousel}>
          <ExactImage source={carousel[slide].image} style={styles.carouselImage} />
          <View style={styles.carouselBar}>
            <Pressable onPress={() => setSlide((slide + carousel.length - 1) % carousel.length)}><Text style={styles.arrow}>‹</Text></Pressable>
            <Text style={styles.carouselLabel}>{carousel[slide].label}</Text>
            <Text style={styles.carouselCount}>{String(slide + 1).padStart(2, '0')}/06</Text>
            <Pressable onPress={() => setSlide((slide + 1) % carousel.length)}><Text style={styles.arrow}>›</Text></Pressable>
          </View>
        </View>

        {/* Índice de marcas */}
        <View style={styles.brandIndex}>
          {brandIndex.map((b) => (
            <Pressable key={b.num} style={styles.brandIndexItem} onPress={() => { setFilter(b.filter); scrollRef.current?.scrollTo({ y: designsY.current, animated: true }); }}>
              <ExactImage source={b.image} style={styles.brandIndexImage} />
              <Text style={styles.brandNum}>{b.num}</Text>
              <Text style={styles.brandName}>{b.name}</Text>
            </Pressable>
          ))}
        </View>

        {/* Historias */}
        <Text style={styles.sectionEyebrow}>EDITORIAL</Text>
        <Text style={styles.sectionTitle}>Historias de STALKER</Text>
        {stories.map((s) => (
          <Pressable key={s.title} style={styles.storyCard} onPress={() => setStory(s)}>
            <ExactImage source={s.image} style={styles.storyImage} />
            <Text style={styles.storyEyebrow}>{s.eyebrow}</Text>
            <Text style={styles.storyTitle}>{s.title}</Text>
          </Pressable>
        ))}

        {/* Diseños */}
        <View onLayout={(e) => { designsY.current = e.nativeEvent.layout.y; }}>
          <Text style={styles.sectionEyebrow}>CATÁLOGO</Text>
          <Text style={styles.sectionTitle}>Diseños</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {filters.map((f) => chip(f, filter === f, () => setFilter(f)))}
        </ScrollView>
        <Pressable style={styles.btnOutlineWide} onPress={() => setPersonalizeOpen(true)}>
          <Text style={styles.btnOutlineText}>Personalizar prenda</Text>
        </Pressable>

        <Text style={styles.railTitle}>STALKER CLOTHING AND DESING</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {designRail.map((d, i) => (
            <Pressable key={d.name} style={styles.railCard} onPress={() => { setCustomDesign(i); setPersonalizeOpen(true); }}>
              <ExactImage source={d.image} style={styles.railImage} />
              <Text style={styles.cardEyebrow}>{d.brand}</Text>
              <Text style={styles.cardName}>{d.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Grid de productos */}
        <View style={styles.grid}>
          {visibleProducts.map((p) => (
            <View key={p.id} style={styles.card}>
              <Pressable onPress={() => openProduct(p)}>
                <ExactImage source={p.image} style={styles.cardImage} />
              </Pressable>
              {p.price != null && (
                <Pressable style={styles.plus} onPress={() => openProduct(p)}><Text style={styles.plusText}>+</Text></Pressable>
              )}
              <Text style={styles.cardEyebrow}>{p.brand.toUpperCase()}</Text>
              <Text style={styles.cardName}>{p.name}</Text>
              <Text style={styles.cardPrice}>{p.price != null ? `$${p.price} más tax` : 'Próximamente'}</Text>
              <Text style={styles.cardStatus}>{statusText[p.status]}</Text>
            </View>
          ))}
        </View>

        {/* TAÍNO destacado */}
        <View style={styles.featured}>
          <ExactImage source={IMG.tainoFront} style={styles.featuredImage} />
          <Text style={styles.featuredEyebrow}>BORIKÉN · PUERTO RICO</Text>
          <Text style={styles.featuredTitle}>TAÍNO Collection</Text>
          <Text style={styles.featuredBody}>Una colección que honra la herencia taína de Puerto Rico: el rostro de nuestros ancestros, el coquí y la fuerza de Borikén, llevados a una camisa premium con logo en relieve. Identidad, historia y flow humilde.</Text>
          <Pressable style={styles.btnCream} onPress={() => openProduct(taino)}>
            <Text style={styles.btnCreamText}>Ver camiseta · $40 más tax</Text>
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>© STALKER LLC · Puerto Rico</Text>
          <Pressable onPress={() => setPanelOpen(true)}><Text style={styles.footerLink}>Panel de tienda</Text></Pressable>
        </View>
      </ScrollView>

      {/* Historia modal */}
      <Modal visible={Boolean(story)} animationType="slide" onRequestClose={() => setStory(null)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setStory(null)}><Text style={styles.close}>Cerrar</Text></Pressable>
            {story && (<>
              <ExactImage source={story.image} style={styles.modalImage} />
              <Text style={styles.storyEyebrow}>{story.eyebrow}</Text>
              <Text style={styles.modalTitle}>{story.title}</Text>
              <Text style={styles.body}>{story.body}</Text>
            </>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Producto modal */}
      <Modal visible={Boolean(selected)} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setSelected(null)}><Text style={styles.close}>Cerrar</Text></Pressable>
            {selected && (<>
              <ExactImage source={selected.image} style={styles.modalImage} />
              {selected.backImage && <ExactImage source={selected.backImage} style={styles.modalImage} />}
              <Text style={styles.cardEyebrow}>{selected.brand.toUpperCase()} · {statusText[selected.status]}</Text>
              <Text style={styles.modalTitle}>{selected.name}</Text>
              <Text style={styles.cardPrice}>{selected.price != null ? `$${selected.price} más tax` : 'Próximamente'}</Text>
              <Text style={styles.body}>{selected.description}</Text>
              <Text style={styles.body}>{selected.launchLabel}</Text>
              {selected.inventoryNote ? <Text style={styles.note}>{selected.inventoryNote}</Text> : null}
              {selected.colors.length > 0 && (<>
                <Text style={styles.label}>Color</Text>
                <View style={styles.chipRowWrap}>{selected.colors.map((c) => chip(c, selectedColor === c, () => setSelectedColor(c)))}</View>
                <Text style={styles.label}>Talla</Text>
                <View style={styles.chipRowWrap}>{selected.sizes.map((s) => {
                  const stock = stockOf(selected, selectedColor, s);
                  return chip(stock === 0 ? `${s} · no` : s, selectedSize === s, () => { if (stock !== 0) setSelectedSize(s); });
                })}</View>
              </>)}
              {selected.price != null
                ? <Pressable style={styles.btnCreamWide} onPress={addToBag}><Text style={styles.btnCreamText}>Añadir a mi bolsa</Text></Pressable>
                : <Text style={styles.note}>Este modelo todavía no está en venta.</Text>}
            </>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Personalizar / Probador modal */}
      <Modal visible={personalizeOpen || probadorOpen} animationType="slide" onRequestClose={() => { setPersonalizeOpen(false); setProbadorOpen(false); }}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => { setPersonalizeOpen(false); setProbadorOpen(false); }}><Text style={styles.close}>Cerrar</Text></Pressable>
            <Text style={styles.modalTitle}>{probadorOpen ? 'Probador' : 'Personalizar prenda'}</Text>
            <ExactImage source={designRail[customDesign].image} style={styles.modalImage} />
            <Text style={styles.body}>{customGarment} · {customColor} · Talla {customSize} · Diseño: {designRail[customDesign].name}</Text>
            <Text style={styles.label}>Prenda</Text>
            <View style={styles.chipRowWrap}>{['Camiseta oversized', 'Camiseta regular', 'Hoodie'].map((g) => chip(g, customGarment === g, () => setCustomGarment(g)))}</View>
            <Text style={styles.label}>Diseño</Text>
            <View style={styles.chipRowWrap}>{designRail.map((d, i) => chip(d.name, customDesign === i, () => setCustomDesign(i)))}</View>
            <Text style={styles.label}>Color</Text>
            <View style={styles.chipRowWrap}>{['Negro', 'Blanco', 'Azul marino', 'Gris carbón', 'Crema', 'Verde olivo'].map((c) => chip(c, customColor === c, () => setCustomColor(c)))}</View>
            <Text style={styles.label}>Talla</Text>
            <View style={styles.chipRowWrap}>{['S', 'M', 'L', 'XL'].map((s) => chip(s, customSize === s, () => setCustomSize(s)))}</View>
            <Pressable style={styles.btnCreamWide} onPress={addCustomToBag}><Text style={styles.btnCreamText}>Añadir a mi bolsa · $40 más tax</Text></Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Bolsa modal */}
      <Modal visible={bagOpen} animationType="slide" onRequestClose={() => setBagOpen(false)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setBagOpen(false)}><Text style={styles.close}>Cerrar</Text></Pressable>
            <Text style={styles.modalTitle}>Mi bolsa</Text>
            {cart.length === 0 ? <Text style={styles.body}>Tu bolsa está vacía.</Text> : cart.map((item, i) => (
              <View key={`${item.productId}-${item.color}-${item.size}-${i}`} style={styles.bagRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  <Text style={styles.body}>{item.color} · Talla {item.size} · x{item.quantity}</Text>
                </View>
                <Text style={styles.cardPrice}>${item.price * item.quantity}</Text>
                <Pressable onPress={() => setCart(cart.filter((_, idx) => idx !== i))}><Text style={styles.close}>Quitar</Text></Pressable>
              </View>
            ))}
            {cart.length > 0 && (<>
              <Text style={styles.body}>Subtotal: ${cartTotal} · Tax y envío se calculan en el checkout seguro.</Text>
              <Pressable style={styles.btnCreamWide} onPress={startCheckout} disabled={checkoutBusy}>
                <Text style={styles.btnCreamText}>{checkoutBusy ? 'Procesando…' : 'Pagar de forma segura'}</Text>
              </Pressable>
            </>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Perfil modal */}
      <Modal visible={profileOpen} animationType="slide" onRequestClose={() => setProfileOpen(false)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setProfileOpen(false)}><Text style={styles.close}>Cerrar</Text></Pressable>
            <ExactImage source={IMG.logo} style={styles.profileLogo} />
            <Text style={styles.modalTitle}>Perfil</Text>
            {sessionUser ? (<>
              <Text style={styles.body}>Hola, {sessionUser.displayName}. {sessionUser.email}</Text>
              <Pressable style={styles.btnOutlineWide} onPress={signOut}><Text style={styles.btnOutlineText}>Cerrar sesión</Text></Pressable>
            </>) : (<>
              <TextInput style={styles.input} placeholder="Tu nombre" placeholderTextColor="#8a7f6a" value={authName} onChangeText={setAuthName} />
              <TextInput style={styles.input} placeholder="Correo" placeholderTextColor="#8a7f6a" autoCapitalize="none" keyboardType="email-address" value={authEmail} onChangeText={setAuthEmail} />
              <TextInput style={styles.input} placeholder="Contraseña" placeholderTextColor="#8a7f6a" secureTextEntry value={authPassword} onChangeText={setAuthPassword} />
              <Pressable style={styles.btnCreamWide} onPress={signIn} disabled={authBusy}><Text style={styles.btnCreamText}>Iniciar sesión</Text></Pressable>
              <Pressable style={styles.btnOutlineWide} onPress={signUp} disabled={authBusy}><Text style={styles.btnOutlineText}>Crear cuenta</Text></Pressable>
            </>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Panel de tienda modal */}
      <Modal visible={panelOpen} animationType="slide" onRequestClose={() => setPanelOpen(false)}>
        <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Pressable onPress={() => setPanelOpen(false)}><Text style={styles.close}>Cerrar</Text></Pressable>
            <Text style={styles.modalTitle}>Panel de tienda</Text>
            <Text style={styles.body}>Modelos en catálogo: {products.length} · En tu bolsa: {cartCount}</Text>
            <Text style={styles.body}>Camisa Taíno en preventa a $40 más tax. Los demás modelos se anuncian como próximos lanzamientos hasta que John confirme precio y fecha.</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const GOLD = '#c9a227';
const CREAM = '#f3ead8';
const BG = '#120e0a';
const PANEL = '#1c1610';
const LINE = '#3a2f1d';
const MUTED = '#b8a888';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#0d0a07', borderBottomWidth: 1, borderBottomColor: GOLD },
  headerLogo: { width: 92 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  langPill: { borderWidth: 1, borderColor: GOLD, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  langText: { color: GOLD, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  headerLink: { color: CREAM, fontSize: 14, fontWeight: '700' },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 48, maxWidth: 860, width: '100%', alignSelf: 'center' },
  eyebrow: { color: GOLD, fontSize: 11, fontWeight: '800', letterSpacing: 4, textAlign: 'center', marginTop: 18 },
  heroLogo: { width: '100%', maxWidth: 520, alignSelf: 'center', marginVertical: 18 },
  heroButtons: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginBottom: 26 },
  btnCream: { backgroundColor: CREAM, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14 },
  btnCreamWide: { backgroundColor: CREAM, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 15, alignItems: 'center', marginTop: 18 },
  btnCreamText: { color: '#171208', fontWeight: '900', letterSpacing: 2, fontSize: 13 },
  btnOutline: { borderWidth: 1, borderColor: GOLD, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14 },
  btnOutlineWide: { borderWidth: 1, borderColor: GOLD, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  btnOutlineText: { color: CREAM, fontWeight: '900', letterSpacing: 2, fontSize: 13 },
  carousel: { backgroundColor: PANEL, borderWidth: 1, borderColor: LINE, borderRadius: 24, padding: 16 },
  carouselImage: { width: '100%' },
  carouselBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  arrow: { color: GOLD, fontSize: 34, fontWeight: '300', paddingHorizontal: 10 },
  carouselLabel: { color: CREAM, fontSize: 11, fontWeight: '800', letterSpacing: 3 },
  carouselCount: { color: MUTED, fontSize: 12, letterSpacing: 2 },
  brandIndex: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 26 },
  brandIndexItem: { width: '18%', minWidth: 96, flexGrow: 1, backgroundColor: PANEL, borderWidth: 1, borderColor: LINE, borderRadius: 16, padding: 10 },
  brandIndexImage: { width: '100%' },
  brandNum: { color: GOLD, fontSize: 11, fontWeight: '900', letterSpacing: 2, marginTop: 8 },
  brandName: { color: CREAM, fontSize: 13, fontWeight: '800' },
  sectionEyebrow: { color: GOLD, fontSize: 11, fontWeight: '800', letterSpacing: 4, marginTop: 44 },
  sectionTitle: { color: CREAM, fontSize: 34, fontWeight: '900', letterSpacing: -0.5, marginBottom: 18 },
  storyCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: LINE, borderRadius: 24, padding: 16, marginBottom: 16 },
  storyImage: { width: '100%' },
  storyEyebrow: { color: GOLD, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginTop: 14 },
  storyTitle: { color: CREAM, fontSize: 26, fontWeight: '900', marginTop: 4 },
  chipRow: { gap: 8, paddingVertical: 4 },
  chipRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: LINE, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: PANEL },
  chipActive: { backgroundColor: CREAM, borderColor: CREAM },
  chipText: { color: CREAM, fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: '#171208' },
  railTitle: { color: MUTED, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginTop: 30, marginBottom: 12 },
  rail: { gap: 12 },
  railCard: { width: 180, backgroundColor: PANEL, borderWidth: 1, borderColor: LINE, borderRadius: 18, padding: 12 },
  railImage: { width: '100%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 30 },
  card: { width: '47%', flexGrow: 1, backgroundColor: PANEL, borderWidth: 1, borderColor: LINE, borderRadius: 20, padding: 14 },
  cardImage: { width: '100%' },
  plus: { alignSelf: 'flex-end', backgroundColor: GOLD, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginTop: -16 },
  plusText: { color: '#171208', fontSize: 20, fontWeight: '900' },
  cardEyebrow: { color: GOLD, fontSize: 10, fontWeight: '800', letterSpacing: 2, marginTop: 10 },
  cardName: { color: CREAM, fontSize: 17, fontWeight: '900', marginTop: 3 },
  cardPrice: { color: CREAM, fontSize: 15, fontWeight: '700', marginTop: 4 },
  cardStatus: { color: MUTED, fontSize: 10, fontWeight: '800', letterSpacing: 2, marginTop: 4 },
  featured: { backgroundColor: '#4a1420', borderWidth: 1, borderColor: '#6e2436', borderRadius: 28, padding: 22, marginTop: 44 },
  featuredImage: { width: '100%' },
  featuredEyebrow: { color: '#e8b4a0', fontSize: 11, fontWeight: '800', letterSpacing: 4, marginTop: 18 },
  featuredTitle: { color: '#fff6ea', fontSize: 38, fontWeight: '900', marginVertical: 8 },
  featuredBody: { color: '#f0d9c8', fontSize: 16, lineHeight: 24, marginBottom: 20 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: LINE, marginTop: 44, paddingTop: 20 },
  footerText: { color: MUTED, fontSize: 13 },
  footerLink: { color: GOLD, fontSize: 13, fontWeight: '800' },
  modalSafe: { flex: 1, backgroundColor: BG },
  modalContent: { padding: 20, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center' },
  close: { color: GOLD, fontWeight: '800', fontSize: 15, marginBottom: 14 },
  modalImage: { width: '100%', marginBottom: 14 },
  modalTitle: { color: CREAM, fontSize: 32, fontWeight: '900', marginVertical: 8 },
  body: { color: MUTED, fontSize: 15, lineHeight: 22, marginTop: 8 },
  note: { color: GOLD, fontSize: 14, lineHeight: 20, marginTop: 10 },
  label: { color: CREAM, fontWeight: '900', letterSpacing: 2, fontSize: 12, marginTop: 20, marginBottom: 10 },
  bagRow: { flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: LINE, paddingVertical: 14 },
  profileLogo: { width: 180, alignSelf: 'center' },
  input: { backgroundColor: PANEL, borderWidth: 1, borderColor: LINE, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: CREAM, fontSize: 15, marginTop: 12 },
});
