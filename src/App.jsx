import PostalCodeCityInput from './PostalCodeCityInput';
import { matchesPreferences, matchesSearch, normalize } from './materialSearch';
import { AnimatePresence } from 'framer-motion';
import PageTransition from './PageTransition';
import {
  House,
  LayoutGrid,
  SquarePlus,
  ShoppingCart,
  Package,
  Menu,
  X,
  Tag,
  Store,
  UserRound,
  LogOut,
  SlidersHorizontal,
  Settings,
  ShieldCheck,
  Clock,
  Moon,
  Sun,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  LockKeyhole,
  Info,
  FileText,
  Camera,
  ImagePlus,
  Check,
  Trees,
  Layers,
  Boxes,
  Pencil,
  Printer,
  Truck,
} from 'lucide-react';
import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import {
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { db, result, photos } from './supabase';
const C = createContext();
const useApp = () => useContext(C);
const euro = (n) => Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const units = ['kg', 'tonne', 'piece', 'lot', 'm', 'm2', 'm3'];
// Charge les données et ignore les réponses devenues obsolètes.
function useLoad(load) {
  const [response, setResponse] = useState(null);

  useEffect(() => {
    let active = true;

    Promise.resolve()
      .then(load)
      .then((data) => {
        if (active) setResponse({ load, data, error: '' });
      })
      .catch((error) => {
        if (active) setResponse({ load, data: null, error: error.message });
      });

    return () => {
      active = false;
    };
  }, [load]);

  return response?.load === load ? response : { data: null, error: '' };
}

function Wait({ q, children }) {
  return q.error ? (
    <p role="alert">{q.error}</p>
  ) : q.data === null ? (
    <p>Chargement…</p>
  ) : (
    children(q.data)
  );
}
function Form({ children, submit, label = 'Enregistrer' }) {
  const [busy, B] = useState(false),
    [error, E] = useState('');
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        B(true);
        E('');
        try {
          await submit(f);
        } catch (x) {
          E(x.message);
        } finally {
          B(false);
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Patientez…' : label}</button>
    </form>
  );
}
const placeholders = {
  title: 'Ex. : Chutes de chêne massif',
  material: 'Ex. : Chêne, cuivre',
  dimensions: 'Ex. : 120 × 30 × 2 cm',
  quantity: 'Ex. : 15',
  unit_price: 'Ex. : 4,50',
  first_name: 'Ex. : Camille',
  last_name: 'Ex. : Martin',
  company_name: 'Ex. : Atelier du bois',
  company: 'Ex. : Atelier du bois',
  siret: '14 chiffres',
  phone: 'Ex. : 06 12 34 56 78',
  address: 'Ex. : 12 rue des Lilas',
  billing_address: 'Ex. : 12 rue des Lilas',
  email: 'Ex. : contact@entreprise.fr',
  description: 'Présentez votre activité',
};
function Field({ name, label, value = '', type = 'text', required = true, ...props }) {
  return (
    <label>
      {label}
      {!required && ' (facultatif)'}
      <input
        placeholder={placeholders[name]}
        name={name}
        defaultValue={value ?? ''}
        type={type}
        required={required}
        {...props}
      />
    </label>
  );
}
function Auth({ register = false }) {
  const nav = useNavigate();
  const [message, M] = useState('');
  return (
    <div className="auth">
      <BrandLogo />
      <h1>{register ? 'Créer un compte professionnel' : 'Bienvenue'}</h1>
      <p>Les ressources des uns, les solutions des autres.</p>
      <Form
        label={register ? 'Envoyer ma demande' : 'Se connecter'}
        submit={async (f) => {
          const email = f.get('email'),
            password = f.get('password');
          if (register) {
            if (password !== f.get('confirmation'))
              throw Error('Les mots de passe ne correspondent pas');
            const data = Object.fromEntries(
              [
                'first_name',
                'last_name',
                'company_name',
                'siret',
                'phone',
                'address',
                'postal_code',
                'city',
              ].map((k) => [k, f.get(k)])
            );
            data.interests = f.getAll('interests');
            const d = await result(
              db.auth.signUp({
                email,
                password,
                options: { data, emailRedirectTo: location.origin },
              })
            );
            if (!d.session) M('Consultez votre messagerie pour confirmer votre inscription.');
            else nav('/');
          } else {
            await result(db.auth.signInWithPassword({ email, password }));
            nav('/');
          }
        }}
      >
        {register && (
          <>
            <h2>Votre entreprise</h2>
            <p>Vous pouvez compléter ces informations ultérieurement.</p>
            {[
              ['first_name', 'Prénom'],
              ['last_name', 'Nom'],
              ['company_name', 'Entreprise'],
              ['siret', 'SIRET'],
              ['phone', 'Téléphone'],
              ['address', 'Adresse'],
            ].map(([n, l]) => (
              <Field key={n} name={n} label={l} required={false} />
            ))}
            <PostalCodeCityInput required={false} />
            <fieldset>
              <legend>Matériaux qui vous intéressent</legend>
              {['Bois', 'Métal', 'Autres'].map((x) => (
                <Interest key={x} x={x} />
              ))}
            </fieldset>
          </>
        )}
        <Field name="email" label="Email" type="email" />
        <Field name="password" label="Mot de passe" type="password" minLength={6} />
        {register && (
          <Field
            name="confirmation"
            label="Confirmer le mot de passe"
            type="password"
            minLength={6}
          />
        )}
      </Form>
      {message && <p>{message}</p>}
      <Link to={register ? '/login' : '/register'}>
        {register ? 'Déjà inscrit ?' : 'Créer un compte'}
      </Link>
    </div>
  );
}
function Validation({ profile, refresh, user }) {
  const [ok, O] = useState(false),
    [error, E] = useState(''),
    [retry, R] = useState(0);
  useEffect(() => {
    const timer = setTimeout(
      async () => {
        try {
          await result(db.rpc('validate_demo_account'));
          O(true);
        } catch (e) {
          E(e.message);
        }
      },
      Math.max(500, 5000 - (Date.now() - new Date(profile.validation_requested_at).getTime()))
    );
    return () => clearTimeout(timer);
  }, [profile.validation_requested_at, retry]);
  return (
    <div className="auth validation">
      <BrandLogo />
      <div className="validation-icon">{ok ? <ShieldCheck size={48} /> : <Clock size={48} />}</div>
      <h1>{ok ? 'Compte validé' : 'En cours de validation'}</h1>
      <p>
        {ok
          ? 'Votre espace professionnel est disponible.'
          : 'Votre demande de validation est en cours de traitement.'}
      </p>
      <small>Vérification simulée pour le MVP — aucun contrôle réel du SIRET.</small>
      {!ok && !error && <div className="progress-demo" />}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button
            onClick={() => {
              E('');
              R((x) => x + 1);
            }}
          >
            Réessayer
          </button>
        </>
      )}
      {ok && <button onClick={() => refresh(user.id)}>Accéder à mon espace</button>}
      <button className="secondary" onClick={() => db.auth.signOut()}>
        Déconnexion
      </button>
    </div>
  );
}
function Interest({ x, checked = false }) {
  const Icon = x === 'Bois' ? Trees : x === 'Métal' ? Layers : Boxes;
  return (
    <label className="interest-card">
      <Icon size={25} />
      <span>{x}</span>
      <input type="checkbox" name="interests" value={x} defaultChecked={checked} />
      <i>
        <Check size={16} />
      </i>
    </label>
  );
}
function Preferences() {
  const { profile, user, refresh } = useApp();
  return (
    <>
      <h1>Mes préférences</h1>
      <Form
        submit={async (f) => {
          await result(
            db
              .from('profiles')
              .update({ interests: f.getAll('interests') })
              .eq('id', user.id)
          );
          await refresh(user.id);
        }}
      >
        {['Bois', 'Métal', 'Autres'].map((x) => (
          <Interest key={x} x={x} checked={profile.interests?.includes(x)} />
        ))}
      </Form>
    </>
  );
}
function BrandLogo() {
  return (
    <picture>
      <img className="brand-light" src="/assets/logo.png" alt="Le Stock d’à côté" />
      <img className="brand-dark" src="/assets/logo-dark.png" alt="Le Stock d’à côté" />
    </picture>
  );
}
function SettingSwitch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      className="settings-switch"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
function SettingsPage() {
  const { profile, user, refresh, dark, setDark } = useApp();
  const nav = useNavigate();
  const { panel } = useParams();
  const [message, M] = useState(''),
    [busy, B] = useState(false);
  const defaults = { orders: true, listings: true, recommendations: false };
  const [prefs, P] = useState(() => ({ ...defaults, ...profile.notification_preferences }));
  const toggle = async (k, v) => {
    const previous = prefs,
      next = { ...prefs, [k]: v };
    P(next);
    B(true);
    M('');
    try {
      await result(
        db.from('profiles').update({ notification_preferences: next }).eq('id', user.id)
      );
      await refresh(user.id);
    } catch (e) {
      P(previous);
      M(e.message);
    } finally {
      B(false);
    }
  };
  const titles = {
    password: 'Modifier le mot de passe',
    status: 'Statut de mon compte',
    about: 'À propos de l’application',
    terms: 'Conditions d’utilisation',
  };
  const item = (Icon, label, path) => (
    <Link className="settings-row" to={'/settings/' + path}>
      <Icon size={20} />
      <span>{label}</span>
      <ChevronRight size={18} className="settings-chevron" />
    </Link>
  );
  return (
    <div className="settings-page">
      <div className="settings-heading">
        <button type="button" aria-label="Retour" onClick={() => nav(panel ? '/settings' : '/')}>
          <ArrowLeft size={23} />
        </button>
        <h1>{titles[panel] || 'Paramètres'}</h1>
      </div>
      {panel ? (
        <section className="settings-detail">
          {panel === 'password' ? (
            <>
              <Form
                label="Modifier le mot de passe"
                submit={async (f) => {
                  if (f.get('password') !== f.get('confirmation'))
                    throw Error('Les mots de passe ne correspondent pas');
                  await result(db.auth.updateUser({ password: f.get('password') }));
                  M('Mot de passe modifié');
                }}
              >
                <Field name="password" label="Nouveau mot de passe" type="password" minLength={6} />
                <Field name="confirmation" label="Confirmation" type="password" minLength={6} />
              </Form>
              {message && <p role="status">{message}</p>}
            </>
          ) : panel === 'status' ? (
            <>
              <p className="verified">
                <ShieldCheck size={22} />{' '}
                {profile.validation_status === 'pending'
                  ? 'En cours de validation'
                  : 'Compte validé'}
              </p>
              <p>Validation simulée pour le MVP. Aucun contrôle réel du SIRET.</p>
            </>
          ) : panel === 'about' ? (
            <>
              <BrandLogo />
              <h2>Le Stock d’à côté</h2>
              <p>Version 4.6.2 — Plateforme professionnelle de réemploi local.</p>
            </>
          ) : (
            <>
              <h2>Conditions d’utilisation</h2>
              <p>
                Les paiements, livraisons et vérifications d’entreprise sont simulés. Aucune
                transaction réelle n’est effectuée.
              </p>
              <p>Les conditions contractuelles définitives ne sont pas encore disponibles.</p>
            </>
          )}
        </section>
      ) : (
        <div className="settings-groups">
          <section>
            <h2>Apparence</h2>
            <div className="settings-row">
              {dark ? <Moon size={20} /> : <Sun size={20} />}
              <span>
                Mode nuit<small>{dark ? 'Activé' : 'Désactivé'}</small>
              </span>
              <SettingSwitch label="Mode nuit" checked={dark} onChange={setDark} />
            </div>
          </section>
          <section>
            <h2>Sécurité</h2>
            {item(LockKeyhole, 'Modifier le mot de passe', 'password')}
            {item(ShieldCheck, 'Statut de mon compte', 'status')}
          </section>
          <section>
            <h2>Notifications</h2>
            {[
              ['orders', 'Suivi des commandes'],
              ['listings', 'Activité de mes annonces'],
              ['recommendations', 'Nouvelles annonces recommandées'],
            ].map(([k, l]) => (
              <div className="settings-row notification-row" key={k}>
                <span>{l}</span>
                <SettingSwitch
                  label={l}
                  checked={!!prefs[k]}
                  disabled={busy}
                  onChange={(v) => toggle(k, v)}
                />
              </div>
            ))}
            {message && <p role="alert">{message}</p>}
          </section>
          <section>
            <h2>À propos</h2>
            {item(Info, 'À propos de l’application', 'about')}
            {item(FileText, 'Conditions d’utilisation', 'terms')}
          </section>
        </div>
      )}
    </div>
  );
}
const scrollPositions = new Map();
const catalogFilters = new Map();

function AnimatedRoutes({ children }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition
        key={location.key}
        entryKey={location.key}
        restore={navigationType === 'POP'}
        positions={scrollPositions}
      >
        <Routes location={location}>{children}</Routes>
      </PageTransition>
    </AnimatePresence>
  );
}
function Profile() {
  const { profile, user, refresh } = useApp();
  const nav = useNavigate();
  return (
    <>
      <h1>Profil professionnel</h1>

      <Link className="button" to="/catalog">
        Passer / Retour au catalogue
      </Link>
      <Form
        submit={async (f) => {
          await result(
            db
              .from('profiles')
              .update({
                ...Object.fromEntries([...f].filter(([k]) => k !== 'interests')),
                interests: f.getAll('interests'),
              })
              .eq('id', user.id)
          );
          await refresh(user.id);
          nav('/catalog');
        }}
      >
        {[
          ['first_name', 'Prénom'],
          ['last_name', 'Nom'],
          ['company_name', 'Entreprise'],
          ['siret', 'SIRET'],
          ['phone', 'Téléphone'],
          ['address', 'Adresse'],
          ['description', 'Présentation'],
        ].map(([n, l]) => (
          <Field key={n} name={n} label={l} value={profile?.[n]} required={false} />
        ))}
        <PostalCodeCityInput postal={profile.postal_code} city={profile.city} required={false} />
        <fieldset>
          <legend>Matériaux qui vous intéressent</legend>
          {['Bois', 'Métal', 'Autres'].map((x) => (
            <Interest key={x} x={x} checked={profile.interests?.includes(x)} />
          ))}
        </fieldset>
      </Form>
    </>
  );
}
function Back() {
  const nav = useNavigate();
  return (
    <button className="back-link" onClick={() => nav(-1)}>
      <ArrowLeft size={20} /> Retour
    </button>
  );
}
const select = '*,categories(name),listing_images(*)';
function Picture({ r }) {
  return r.listing_images?.[0]?.url ? (
    <img className="picture" src={r.listing_images[0].url} alt={r.title} />
  ) : (
    <div className="picture placeholder">{r.material}</div>
  );
}
function Catalog({ mine = false }) {
  const { user, profile } = useApp();
  const { key } = useLocation();
  const filterKey = user.id + ':' + key;
  const saved = catalogFilters.get(filterKey);
  const [search, S] = useState(saved?.search ?? ''),
    [cat, K] = useState(saved?.cat ?? ''),
    [condition, Cond] = useState(saved?.condition ?? ''),
    [city, City] = useState(saved?.city ?? ''),
    [max, Max] = useState(saved?.max ?? ''),
    [unit, Unit] = useState(saved?.unit ?? ''),
    [material, Material] = useState(saved?.material ?? ''),
    [expanded, setExpanded] = useState(saved?.expanded ?? false),
    [all, setAll] = useState(saved?.all ?? false);
  useEffect(() => {
    catalogFilters.set(filterKey, {
      search,
      cat,
      condition,
      city,
      max,
      unit,
      material,
      expanded,
      all,
    });
  }, [filterKey, search, cat, condition, city, max, unit, material, expanded, all]);
  const q = useLoad(
    useCallback(
      async () =>
        photos(
          await result(
            mine
              ? db
                  .from('listings')
                  .select(select)
                  .eq('seller_id', user.id)
                  .order('created_at', { ascending: false })
              : db
                  .from('listings')
                  .select(select)
                  .eq('status', 'active')
                  .neq('seller_id', user.id)
                  .gt('quantity', 0)
                  .order('created_at', { ascending: false })
          )
        ),
      [mine, user.id]
    )
  );
  const categories = useLoad(useCallback(() => result(db.from('categories').select('*')), []));
  return (
    <>
      <div className="hero">
        <h1>{mine ? 'Mes annonces' : 'Des ressources à deux pas'}</h1>
        <p>
          {mine
            ? 'Gérez vos matériaux disponibles.'
            : 'Donnez une seconde vie aux matériaux professionnels.'}
        </p>
        <Link className="button" to="/listings/new">
          + Publier une annonce
        </Link>
      </div>
      <div className="filters">
        {!mine && !!profile.interests?.length && (
          <>
            <p>{all ? 'Toutes les annonces' : 'Préférences : ' + profile.interests.join(', ')}</p>
            <button type="button" onClick={() => setAll(!all)}>
              {all ? 'Appliquer mes préférences' : 'Voir toutes les annonces'}
            </button>
          </>
        )}
        <input
          placeholder="Rechercher un matériau ou une ville"
          value={search}
          onChange={(e) => S(e.target.value)}
        />
        <select value={cat} onChange={(e) => K(e.target.value)}>
          <option value="">Toutes les catégories</option>
          {categories.data
            ?.filter((c) => ['bois', 'metal', 'autres'].includes(c.slug))
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <details open={expanded} onToggle={(e) => setExpanded(e.currentTarget.open)}>
          <summary>
            <SlidersHorizontal size={18} /> Filtres avancés <ChevronRight size={16} />
          </summary>
          <input
            placeholder="Matière précise (ex. Acier)"
            value={material}
            onChange={(e) => Material(e.target.value)}
          />
          <select value={condition} onChange={(e) => Cond(e.target.value)}>
            <option value="">Tous les états</option>
            {Object.entries({ new: 'Neuf', very_good: 'Très bon', good: 'Bon', used: 'Usagé' }).map(
              ([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              )
            )}
          </select>
          <input
            placeholder="Ville ou code postal"
            value={city}
            onChange={(e) => City(e.target.value)}
          />
          <input
            type="number"
            min="0"
            placeholder="Prix unitaire maximum"
            value={max}
            onChange={(e) => Max(e.target.value)}
          />
          <select value={unit} onChange={(e) => Unit(e.target.value)}>
            <option value="">Toutes les unités</option>
            {units.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
          <button
            onClick={() => {
              S('');
              K('');
              Cond('');
              City('');
              Max('');
              Unit('');
              Material('');
            }}
          >
            Réinitialiser
          </button>
        </details>
      </div>
      <Wait q={q}>
        {(rows) => {
          const filtered = rows.filter(
            (r) =>
              (mine || all || matchesPreferences(r, profile.interests)) &&
              (!material || normalize(r.material).includes(normalize(material))) &&
              (!cat || r.category_id === cat) &&
              (!condition || r.condition === condition) &&
              (!unit || r.unit === unit) &&
              (!max || Number(r.unit_price) <= Number(max)) &&
              (!city || `${r.city} ${r.postal_code}`.toLowerCase().includes(city.toLowerCase())) &&
              matchesSearch(r, search)
          );
          return (
            <div className="cards">
              {filtered.length === 0 && <p>Aucune annonce disponible.</p>}
              {filtered.map((r) => (
                <article key={r.id}>
                  <Link to={'/listings/' + r.id}>
                    <Picture r={r} />
                    <div className="inside">
                      <small>
                        {r.categories?.name} · {r.city} ({r.postal_code})
                      </small>
                      <h2>{r.title}</h2>
                      <strong>
                        {euro(r.unit_price)} / {r.unit}
                      </strong>
                      <p>
                        {r.quantity} {r.unit} disponibles
                      </p>
                    </div>
                  </Link>

                  {mine && (
                    <Link className="listing-edit" to={'/listings/' + r.id + '/edit'}>
                      <Pencil size={14} strokeWidth={1.7} /> Modifier
                    </Link>
                  )}
                </article>
              ))}
            </div>
          );
        }}
      </Wait>
    </>
  );
}
function Detail() {
  const { id } = useParams(),
    { user, add, cart } = useApp();
  const [qty, Q] = useState(1),
    [message, M] = useState('');
  const q = useLoad(
    useCallback(
      async () =>
        (await photos([await result(db.from('listings').select(select).eq('id', id).single())]))[0],
      [id]
    )
  );
  return (
    <Wait q={q}>
      {(r) => {
        const remaining = Math.max(
          0,
          Math.round(
            (Number(r.quantity) - Number(cart.find((item) => item.id === r.id)?.qty || 0)) * 1000
          ) / 1000
        );
        return (
          <>
            <Back />
            <h1>{r.title}</h1>
            <div className="detail">
              <div>
                <Picture r={r} />
                {r.listing_images.slice(1).map((i) => (
                  <img key={i.id} className="thumb" src={i.url} alt="Matériau" />
                ))}
              </div>
              <section>
                <p>
                  {r.city} · {r.postal_code}
                </p>
                <h2>
                  {euro(r.unit_price)} / {r.unit}
                </h2>
                <p>{r.description}</p>
                <p>
                  {r.material}
                  {r.dimensions?.trim() ? ` · ${r.dimensions}` : ''} · {r.quantity} {r.unit}{' '}
                  disponibles
                </p>
                <p>
                  État :{' '}
                  {{ new: 'Neuf', very_good: 'Très bon', good: 'Bon', used: 'Usagé' }[r.condition]}
                </p>
                {r.seller_id === user.id ? (
                  <Link className="button" to={'/listings/' + id + '/edit'}>
                    Modifier
                  </Link>
                ) : remaining <= 0 || r.status !== 'active' ? (
                  <p>Aucune quantité supplémentaire disponible.</p>
                ) : (
                  <Form
                    label="Ajouter au panier"
                    submit={() => {
                      add(r, Number(qty));
                      M('Ajouté au panier');
                    }}
                  >
                    <label>
                      Quantité (maximum : {remaining})
                      <input
                        type="number"
                        min={['piece', 'lot'].includes(r.unit) ? 1 : 0.001}
                        max={remaining}
                        step={['piece', 'lot'].includes(r.unit) ? 1 : 0.001}
                        value={qty}
                        onChange={(e) => Q(e.target.value)}
                      />
                    </label>
                  </Form>
                )}
                {message && (
                  <p>
                    {message} · <Link to="/cart">Voir le panier</Link>
                  </p>
                )}
              </section>
            </div>
          </>
        );
      }}
    </Wait>
  );
}
function ListingForm() {
  const { id } = useParams(),
    { user, profile } = useApp(),
    nav = useNavigate();
  const q = useLoad(
    useCallback(
      async () => ({
        cats: await result(db.from('categories').select('*')),
        r: id ? await result(db.from('listings').select(select).eq('id', id).single()) : {},
      }),
      [id]
    )
  );
  const [err, E] = useState(''),
    [chosen, Choose] = useState(null),
    [materialChoice, ChooseMaterial] = useState(null);
  return (
    <Wait q={q}>
      {({ cats, r }) => (
        <>
          <h1>{id ? 'Modifier' : 'Publier'} une annonce</h1>
          <Form
            label="Enregistrer l’annonce"
            submit={async (f) => {
              const files = [...f.getAll('images'), ...f.getAll('camera')].filter((x) => x.size);
              if (files.length + (r.listing_images?.length || 0) > 5)
                throw Error('Maximum 5 photos');
              for (const file of files)
                if (
                  file.size > 5242880 ||
                  !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
                )
                  throw Error('Photo JPEG, PNG ou WebP, 5 Mo maximum');
              if (!files.length && !r.listing_images?.length)
                throw Error('Ajoutez au moins une photo');
              const v = Object.fromEntries(f);
              delete v.images;
              delete v.camera;
              if (v.material_choice && v.material_choice !== 'Autre matière')
                v.material = v.material_choice;
              delete v.material_choice;
              if (!v.material?.trim()) throw Error('Précisez la matière');
              v.material = v.material.trim();
              v.description = v.description || '';
              v.dimensions = v.dimensions?.trim() || null;
              v.seller_id = user.id;
              v.quantity = Number(v.quantity);
              v.unit_price = Number(v.unit_price);
              if (['piece', 'lot'].includes(v.unit) && !Number.isInteger(v.quantity))
                throw Error('Quantité entière requise');
              const row = await result(
                (id ? db.from('listings').update(v).eq('id', id) : db.from('listings').insert(v))
                  .select()
                  .single()
              );
              for (const [i, file] of files.entries()) {
                const path = `${user.id}/${row.id}/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
                await result(db.storage.from('listing-images').upload(path, file));
                try {
                  await result(
                    db.from('listing_images').insert({
                      listing_id: row.id,
                      image_url: path,
                      storage_path: path,
                      position: (r.listing_images?.length || 0) + i,
                    })
                  );
                } catch (e) {
                  await db.storage.from('listing-images').remove([path]);
                  throw e;
                }
              }
              nav('/my-listings');
            }}
          >
            <Field name="title" label="Titre" value={r.title} />
            <label>
              Catégorie
              <select
                name="category_id"
                value={chosen ?? r.category_id ?? cats.find((c) => c.slug === 'bois')?.id}
                onChange={(e) => {
                  Choose(e.target.value);
                  ChooseMaterial('');
                }}
              >
                {cats
                  .filter((c) => ['bois', 'metal', 'autres'].includes(c.slug))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            {(() => {
              const slug = cats.find(
                (c) => c.id === (chosen ?? r.category_id ?? cats.find((c) => c.slug === 'bois')?.id)
              )?.slug;
              const options =
                slug === 'bois'
                  ? ['Chêne', 'Hêtre', 'Pin', 'Sapin', 'Noyer', 'Contreplaqué', 'MDF', 'OSB']
                  : ['Acier', 'Aluminium', 'Inox', 'Cuivre', 'Fer', 'Laiton', 'Acier galvanisé'];
              const selected =
                materialChoice ??
                (r.material ? (options.includes(r.material) ? r.material : 'Autre matière') : '');
              return slug === 'autres' ? (
                <Field
                  key="other"
                  name="material"
                  label="À préciser"
                  value={chosen === null ? r.material : ''}
                />
              ) : (
                <>
                  <label>
                    Matière
                    <select
                      required
                      name="material_choice"
                      value={selected}
                      onChange={(e) => ChooseMaterial(e.target.value)}
                    >
                      <option value="">Sélectionner une matière</option>
                      {[...options, 'Autre matière'].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                  {selected === 'Autre matière' && (
                    <Field
                      key={slug}
                      name="material"
                      label="À préciser"
                      value={chosen === null ? r.material : ''}
                    />
                  )}
                </>
              );
            })()}
            <label>
              Description
              <textarea
                name="description"
                required
                placeholder="Ex. : Chutes de mobilier, bois brut non traité."
                defaultValue={r.description}
              />
            </label>
            <Field name="dimensions" label="Dimensions" value={r.dimensions} required={false} />
            <small>Indiquez les dimensions approximatives si elles sont pertinentes.</small>
            <label>
              État
              <select name="condition" defaultValue={r.condition || 'good'}>
                {Object.entries({
                  new: 'Neuf',
                  very_good: 'Très bon',
                  good: 'Bon',
                  used: 'Usagé',
                }).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <div className="quantity-row">
              <Field
                name="quantity"
                label="Quantité disponible"
                type="number"
                min="0.001"
                step="0.001"
                value={r.quantity}
              />
              <label>
                Unité
                <select name="unit" defaultValue={r.unit}>
                  {units.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
            </div>
            <Field
              name="unit_price"
              label="Prix unitaire (€), 0 pour un don"
              type="number"
              min="0"
              step="0.01"
              value={r.unit_price ?? ''}
              required={false}
            />
            <PostalCodeCityInput
              postal={r.postal_code || profile.postal_code}
              city={r.city || profile.city}
            />
            <fieldset>
              <legend>Photos (5 maximum)</legend>
              <div className="photo-options">
                <label>
                  <Camera />
                  Prendre une photo
                  <input
                    type="file"
                    name="camera"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                  />
                </label>
                <label>
                  <ImagePlus />
                  Choisir des fichiers
                  <input
                    type="file"
                    name="images"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                  />
                </label>
              </div>
            </fieldset>
          </Form>
          {id && (
            <button
              className="danger"
              onClick={async () => {
                if (!confirm('Supprimer cette annonce ?')) return;
                try {
                  const paths = r.listing_images.map((i) => i.storage_path).filter(Boolean);
                  if (paths.length) await result(db.storage.from('listing-images').remove(paths));
                  await result(db.from('listings').delete().eq('id', id));
                  nav('/my-listings');
                } catch (e) {
                  E(e.message);
                }
              }}
            >
              Supprimer
            </button>
          )}
          {err && <p role="alert">{err}</p>}
        </>
      )}
    </Wait>
  );
}
// Vérification du stock actuel avant le devis et avant la commande.
async function checkCartStock(cart, userId) {
  const rows = await result(
    db
      .from('listings')
      .select('id,seller_id,status,quantity,unit')
      .in(
        'id',
        cart.map((r) => r.id)
      )
  );
  for (const item of cart) {
    const row = rows.find((r) => r.id === item.id);
    const qty = Number(item.qty);
    if (
      !row ||
      row.seller_id === userId ||
      row.status !== 'active' ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      qty > Number(row.quantity) ||
      (['piece', 'lot'].includes(row.unit) && !Number.isInteger(qty))
    ) {
      throw Error(
        `Stock insuffisant pour ${item.title}. Revenez au panier pour retirer cet article.`
      );
    }
  }
}
function Cart({ checkout = false }) {
  const { cart, setCart, profile, user } = useApp(),
    nav = useNavigate();
  const [quote, Q] = useState(null);
  const settings = useLoad(useCallback(() => result(db.from('settings').select('*')), []));
  const subtotal = cart.reduce((s, r) => s + Math.round(r.qty * r.unit_price * 100) / 100, 0);
  const fee =
    Math.round(
      Number(settings.data?.find((x) => x.key === 'delivery_fee')?.value ?? 20) *
        Number(settings.data?.find((x) => x.key === 'buyer_delivery_share')?.value ?? 0.5) *
        100
    ) / 100;
  return (
    <>
      <h1>
        {checkout
          ? quote
            ? 'Bon de commande provisoire'
            : 'Informations de livraison'
          : 'Mon panier'}
      </h1>
      {!cart.length ? (
        <p>
          Votre panier est vide. <Link to="/catalog">Voir le catalogue</Link>
        </p>
      ) : (
        <>
          <section>
            {cart.map((r) => (
              <div className="line" key={r.id}>
                <div>
                  <strong>{r.title}</strong>
                  <p>
                    {r.qty} {r.unit} × {euro(r.unit_price)}
                  </p>
                </div>
                <strong>{euro(r.qty * r.unit_price)}</strong>
                {!checkout && (
                  <button onClick={() => setCart(cart.filter((x) => x.id !== r.id))}>
                    Retirer
                  </button>
                )}
              </div>
            ))}
            <p>Sous-total : {euro(subtotal)}</p>
            <p>Part livraison acheteur : {euro(fee)}</p>
            <h2>Total estimé : {euro(subtotal + fee)}</h2>
          </section>
          {checkout ? (
            quote ? (
              <>
                <section>
                  <h2>Entreprise qui commande</h2>
                  <p>
                    {quote.company} · {quote.email}
                  </p>
                  <p>
                    {quote.billing_address}, {quote.billing_postal_code} {quote.billing_city}
                  </p>
                  <h2>Livraison</h2>
                  <p>
                    {quote.address}, {quote.postal_code} {quote.city}
                  </p>
                  <p>Paiement simulé, aucun débit réel.</p>
                </section>
                <button onClick={() => Q(null)}>Modifier les informations</button>
                <Form
                  label="Commander et payer"
                  submit={async () => {
                    await checkCartStock(cart, user.id);
                    const id = await result(
                      db.rpc('create_order', {
                        p_items: cart.map((r) => ({ listing_id: r.id, quantity: r.qty })),
                        p_delivery_address: quote.address,
                        p_delivery_postal_code: quote.postal_code,
                        p_delivery_city: quote.city,
                      })
                    );
                    setCart([]);
                    nav('/orders/' + id + '/confirmation');
                  }}
                />
              </>
            ) : (
              <Form
                label="Calculer mes frais"
                submit={async (f) => {
                  await checkCartStock(cart, user.id);
                  Q(Object.fromEntries(f));
                }}
              >
                <h2>Entreprise qui commande</h2>
                <Field name="company" label="Nom de l’entreprise" value={profile.company_name} />
                <Field name="email" label="Email" type="email" value={user.email} />
                <Field
                  name="billing_address"
                  label="Adresse entreprise"
                  value={profile.address || ''}
                />
                <PostalCodeCityInput
                  prefix="billing_"
                  postal={profile.postal_code}
                  city={profile.city}
                />
                <h2>Adresse de livraison (modifiable)</h2>
                <Field name="address" label="Adresse" value={profile.address || ''} />
                <PostalCodeCityInput postal={profile.postal_code} city={profile.city} />
              </Form>
            )
          ) : (
            <Link className="button" to="/checkout">
              Commander
            </Link>
          )}
        </>
      )}
    </>
  );
}
const stages = [
  'Commande créée',
  'Paiement reçu',
  'Marchandise collectée',
  'En cours de livraison',
  'Livrée',
  'Réception confirmée',
  'Paiement reversé au vendeur',
];
function Tracking({ r }) {
  const [step, S] = useState(
    Number(
      localStorage.getItem('tracking-' + r.id) ||
        ({ confirmed: 1, preparing: 2, shipped: 3, delivered: 4 }[r.status] ?? 1)
    )
  );
  const date = new Date(r.created_at);
  date.setDate(date.getDate() + 3);
  return (
    <section>
      <h2>Suivi de livraison</h2>
      <p>Livraison estimée : {date.toLocaleDateString('fr-FR')}</p>
      <small>Suivi simulé</small>
      <ol className="tracking">
        {stages.map((x, i) => (
          <li className={i <= step ? 'complete' : ''} key={x}>
            {x}
          </li>
        ))}
      </ol>
      {step < 6 && (
        <button
          onClick={() => {
            localStorage.setItem('tracking-' + r.id, String(step + 1));
            S(step + 1);
          }}
        >
          {step === 4 ? 'Confirmer la réception' : 'Simuler l’étape suivante'}
        </button>
      )}
    </section>
  );
}
function Home() {
  const { profile, user } = useApp();
  const q = useLoad(
    useCallback(
      () =>
        result(db.from('orders').select('*').order('created_at', { ascending: false }).limit(1)),
      []
    )
  );
  const recent = useLoad(
    useCallback(
      async () =>
        photos(
          await result(
            db
              .from('listings')
              .select(select)
              .eq('status', 'active')
              .neq('seller_id', user.id)
              .gt('quantity', 0)
              .order('created_at', { ascending: false })
              .limit(30)
          )
        ),
      [user.id]
    )
  );
  return (
    <div className="home">
      <div className="home-hero">
        <small>VOTRE RÉSEAU LOCAL</small>
        <h1>Bonjour{profile.first_name ? ' ' + profile.first_name : ''} !</h1>
        <p>De nouvelles ressources, tout près de vous.</p>
        <Link className="button" to="/catalog">
          Explorer le catalogue <ArrowRight size={17} />
        </Link>
      </div>
      <div className="quick-actions">
        <Link to="/listings/new">
          <SquarePlus />
          Publier
        </Link>
        <Link to="/my-listings">
          <Tag />
          Mes annonces
        </Link>
        <Link to="/sales">
          <Store />
          Mes ventes
        </Link>
      </div>
      <div className="section-heading">
        <h2>Ma dernière commande</h2>
        <Link to="/orders">Tout voir</Link>
      </div>
      <Wait q={q}>
        {(rows) =>
          rows.length ? (
            <Link className="order-preview" to={'/orders/' + rows[0].id}>
              <Package />
              <div>
                <strong>Commande #{rows[0].order_number}</strong>
                <p>
                  {
                    stages[
                      Number(
                        localStorage.getItem('tracking-' + rows[0].id) ||
                          ({ confirmed: 1, preparing: 2, shipped: 3, delivered: 4 }[
                            rows[0].status
                          ] ??
                            1)
                      )
                    ]
                  }{' '}
                  · {euro(rows[0].total)}
                </p>
              </div>
              <ArrowRight size={18} />
            </Link>
          ) : (
            <div className="empty-preview">
              <Package />
              <p>Aucune commande pour le moment.</p>
            </div>
          )
        }
      </Wait>
      <div className="section-heading">
        <h2>Dernières annonces</h2>
        <Link to="/catalog">Tout voir</Link>
      </div>
      <Wait q={recent}>
        {(rows) => (
          <div className="cards">
            {rows.slice(0, 4).map((r) => (
              <article key={r.id}>
                <Link to={'/listings/' + r.id}>
                  <Picture r={r} />
                  <div className="inside">
                    <small>{r.city}</small>
                    <h2>{r.title}</h2>
                    <strong>
                      {euro(r.unit_price)} / {r.unit}
                    </strong>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </Wait>
      <div className="section-heading">
        <h2>Pour vous</h2>
        <Link to="/preferences">Préférences</Link>
      </div>
      <Wait q={recent}>
        {(rows) => {
          const matches = rows.filter((r) => matchesPreferences(r, profile.interests));
          return matches.length ? (
            <div className="cards">
              {matches.slice(0, 4).map((r) => (
                <article key={r.id}>
                  <Link to={'/listings/' + r.id}>
                    <Picture r={r} />
                    <div className="inside">
                      <h2>{r.title}</h2>
                      <strong>
                        {euro(r.unit_price)} / {r.unit}
                      </strong>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p>Aucune annonce ne correspond actuellement à vos préférences.</p>
          );
        }}
      </Wait>
    </div>
  );
}
function Orders({ sales = false, confirmation = false }) {
  const { id } = useParams();
  const [search, S] = useState('');
  const q = useLoad(
    useCallback(async () => {
      const rows = await result(
        sales
          ? id
            ? db.from('my_sales').select('*').eq('id', id)
            : db.from('my_sales').select('*').order('created_at', { ascending: false })
          : id
            ? db.from('orders').select('*,order_items(*)').eq('id', id)
            : db.from('orders').select('*,order_items(*)').order('created_at', { ascending: false })
      );
      return rows;
    }, [sales, id])
  );
  return (
    <>
      {sales && id && (
        <Link className="back-link" to="/sales">
          <ArrowLeft size={20} /> Mes ventes
        </Link>
      )}
      <h1>
        {sales
          ? id
            ? 'Détail de la vente'
            : 'Mes ventes'
          : confirmation
            ? 'Commande confirmée ✓'
            : 'Mes commandes'}
      </h1>
      {!id && (
        <input
          placeholder="Rechercher une commande, matière…"
          value={search}
          onChange={(e) => S(e.target.value)}
        />
      )}
      <Wait q={q}>
        {(rows) => (
          <>
            {!rows.length && <p>{sales ? 'Aucune vente.' : 'Aucune commande.'}</p>}
            {rows
              .filter((r) => JSON.stringify(r).toLowerCase().includes(search.toLowerCase()))
              .map((r) => (
                <section key={r.id}>
                  <h2>
                    {sales ? 'Vente' : 'Bon de commande'} #{r.order_number}
                  </h2>
                  <p>
                    {new Date(r.created_at).toLocaleDateString('fr-FR')} · {r.status}
                  </p>
                  {sales ? (
                    <>
                      <p>
                        Destination :{' '}
                        {r.buyer_city || r.buyer_postal_code
                          ? `${r.buyer_city || ''} ${r.buyer_postal_code || ''}`
                          : 'Non renseignée'}
                      </p>
                      <p>
                        {r.listing_title} · {r.material} · {r.quantity} {r.unit}
                      </p>
                      {id && (
                        <p>
                          Prix unitaire : {euro(r.unit_price)} / {r.unit}
                        </p>
                      )}
                      <p>Sous-total : {euro(r.subtotal)}</p>
                      <p>Part livraison vendeur : {euro(r.seller_delivery_fee)}</p>
                      <p>Montant net simulé : {euro(r.net_amount)}</p>
                      {id ? (
                        <p>Paiement simulé · Aucun débit réel</p>
                      ) : (
                        <Link className="sale-detail-link" to={'/sales/' + r.id}>
                          Voir les détails <ChevronRight size={18} />
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      {r.order_items?.map((i) => (
                        <div key={i.id}>
                          <p>
                            {i.listing_title} · {i.material} · {i.quantity} {i.unit} ·{' '}
                            {euro(i.subtotal)}
                          </p>
                        </div>
                      ))}
                      <p>
                        Adresse : {r.delivery_address}, {r.delivery_postal_code} {r.delivery_city}
                      </p>
                      <p>Sous-total : {euro(r.subtotal)}</p>
                      <p>Livraison : {euro(r.buyer_delivery_fee)}</p>
                      <strong>Total : {euro(r.total)}</strong>
                      <p>Paiement simulé · Aucun débit réel</p>
                      <div className="order-actions">
                        {!id && (
                          <Link className="button" to={'/orders/' + r.id}>
                            <Truck size={18} /> Suivre la commande
                          </Link>
                        )}
                        <button className="order-print" onClick={() => window.print()}>
                          <Printer size={18} /> Imprimer le bon de commande
                        </button>
                      </div>
                      {id && <Tracking r={r} />}
                    </>
                  )}
                </section>
              ))}
          </>
        )}
      </Wait>
      {confirmation && (
        <>
          <Link className="button" to="/orders">
            Mes commandes
          </Link>{' '}
          <Link to="/catalog">Retour au catalogue</Link>
        </>
      )}
    </>
  );
}
export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('stock-theme') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('stock-theme', dark ? 'dark' : 'light');
  }, [dark]);
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
    return () => subscription.unsubscribe();
  }, []);

  if (user === undefined) return <p>Chargement…</p>;
  if (!user)
    return (
      <AnimatedRoutes>
        <Route path="/register" element={<Auth register />} />
        <Route path="*" element={<Auth />} />
      </AnimatedRoutes>
    );
  return <AuthenticatedApp key={user.id} user={user} dark={dark} setDark={setDark} />;
}

// Le changement de compte réinitialise le profil et le panier local.
function AuthenticatedApp({ user, dark, setDark }) {
  const userId = user.id;
  const [profile, P] = useState(null);
  const [error, E] = useState('');
  const [drawer, D] = useState(false);
  const [cart, Ca] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('stock-cart-' + userId) || '[]');
    } catch {
      return [];
    }
  });

  const refresh = async (id) => {
    P(await result(db.from('profiles').select('*').eq('id', id).single()));
  };

  useEffect(() => {
    let active = true;
    result(db.from('profiles').select('*').eq('id', userId).single())
      .then((data) => {
        if (active) P(data);
      })
      .catch((error) => {
        if (active) E(error.message);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const setCart = (v) => {
    Ca(v);
    localStorage.setItem('stock-cart-' + user.id, JSON.stringify(v));
  };
  const add = (r, qty) => {
    const old = cart.find((x) => x.id === r.id);
    const total = Math.round((qty + Number(old?.qty || 0)) * 1000) / 1000;
    if (
      r.seller_id === user.id ||
      r.status !== 'active' ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      Math.abs(qty * 1000 - Math.round(qty * 1000)) > 1e-7 ||
      (['piece', 'lot'].includes(r.unit) && !Number.isInteger(qty)) ||
      total > Number(r.quantity)
    )
      throw Error('Quantité indisponible');
    setCart([
      ...cart.filter((x) => x.id !== r.id),
      {
        id: r.id,
        title: r.title,
        unit: r.unit,
        unit_price: r.unit_price,
        qty: total,
      },
    ]);
  };
  if (error)
    return (
      <p role="alert">
        {error} <button onClick={() => db.auth.signOut()}>Déconnexion</button>
      </p>
    );
  if (!profile) return <p>Chargement du profil…</p>;
  if (profile.validation_status === 'pending')
    return <Validation profile={profile} refresh={refresh} user={user} />;
  const links = [
    ['/', 'Accueil', House],
    ['/catalog', 'Catalogue', LayoutGrid],
    ['/listings/new', 'Publier', SquarePlus],
    ['/my-listings', 'Mes annonces', Tag],
    ['/cart', 'Panier', ShoppingCart],
    ['/orders', 'Mes commandes', Package],
    ['/sales', 'Mes ventes', Store],
    ['/profile', 'Mon profil', UserRound],
  ];
  const bottom = [links[1], links[2], links[0], links[4], links[5]];
  return (
    <C.Provider value={{ user, profile, refresh, cart, setCart, add, dark, setDark }}>
      <div className="shell">
        <header className="topbar">
          <button aria-label="Ouvrir le menu" onClick={() => D(true)}>
            <Menu />
          </button>
          <Link to="/">
            <BrandLogo />
          </Link>
        </header>
        {drawer && (
          <div className="drawer-overlay" onClick={() => D(false)}>
            <div className="drawer" onClick={(e) => e.stopPropagation()}>
              <button aria-label="Fermer le menu" onClick={() => D(false)}>
                <X />
              </button>
              <div className="drawer-profile">
                <h2>{profile.company_name}</h2>
                <p className="verified">
                  <ShieldCheck size={18} /> Compte validé
                </p>
              </div>
              {[
                ...links.filter((x) => x[0] !== '/listings/new'),
                ['/preferences', 'Mes préférences', SlidersHorizontal],
                ['/settings', 'Paramètres', Settings],
              ].map(([p, l, I]) => (
                <NavLink end={p === '/'} key={p} to={p} onClick={() => D(false)}>
                  <I size={20} />
                  {l}
                </NavLink>
              ))}
              <button
                onClick={() => {
                  D(false);
                  db.auth.signOut();
                }}
              >
                <LogOut size={20} /> Déconnexion
              </button>
            </div>
          </div>
        )}
        <nav className="bottomnav">
          {bottom.map(([p, l, I]) => (
            <NavLink end={p === '/'} key={p} to={p} aria-label={l} title={l}>
              <I size={25} />
              {p === '/cart' && cart.length > 0 && <small>{cart.length}</small>}
            </NavLink>
          ))}
        </nav>
        <main>
          <AnimatedRoutes>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/my-listings" element={<Catalog mine />} />
            <Route path="/listings/new" element={<ListingForm />} />
            <Route path="/listings/:id/edit" element={<ListingForm />} />
            <Route path="/listings/:id" element={<Detail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Cart checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<Orders />} />
            <Route path="/orders/:id/confirmation" element={<Orders confirmation />} />
            <Route path="/sales" element={<Orders sales />} />
            <Route path="/sales/:id" element={<Orders sales />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/preferences" element={<Preferences />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/:panel" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </AnimatedRoutes>
        </main>
      </div>
    </C.Provider>
  );
}
