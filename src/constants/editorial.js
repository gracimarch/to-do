export const QUOTES = [
  '«El éxito es la suma de pequeños esfuerzos repetidos día tras día.» — Robert Collier',
  '«No importa lo lento que vayas, siempre y cuando no te detengas.» — Confucio',
  '«La educación es el arma más poderosa para cambiar el mundo.» — Nelson Mandela',
  '«Cada logro comienza con la decisión de intentarlo.»',
  '«Estudiar no es llenar un vacío, es encender una llama.» — W. B. Yeats',
  '«Hoy es un gran día para aprender algo nuevo.»',
  '«Cada página que estudies te acerca más a tus sueños.»',
  '«Cree en vos misma y todo será posible.»',
  '«Los pequeños pasos también cuentan.»',
];

export const PRIORITY_LABELS = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

export const PRIORITY_ORDER = {
  high: 0,
  medium: 1,
  low: 2,
};

export const THEMES = [
  { id: 'theme-blue', label: 'Pizarra', primary: '#365773', secondary: '#e9eff4' },
  { id: 'theme-green', label: 'Bosque', primary: '#355e53', secondary: '#e8f0ed' },
  { id: 'theme-beige', label: 'Pergamino', primary: '#7a5c3e', secondary: '#f2ebe1' },
  { id: 'theme-pink', label: 'Rosa', primary: '#8f4f63', secondary: '#f5eaee' },
  { id: 'theme-purple', label: 'Ciruela', primary: '#5e4b82', secondary: '#eeebf5' },
  { id: 'theme-coral', label: 'Terracota', primary: '#a65238', secondary: '#f7ece8' },
  { id: 'theme-mint', label: 'Salvia', primary: '#317865', secondary: '#e6f2ee' },
];

export const VALID_THEME_IDS = THEMES.map((t) => t.id);

export const NOTE_COLORS = ['yellow', 'pink', 'blue', 'green', 'purple'];

export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const VIEW_META = {
  today: { title: 'Hoy', sectionTitle: 'Tareas de hoy' },
  calendar: { title: 'Calendario', sectionTitle: 'Calendario Mensual' },
  tomorrow: { title: 'Mañana', sectionTitle: 'Tareas de mañana' },
  week: { title: 'Esta semana', sectionTitle: 'Tareas de la semana' },
  all: { title: 'Todas', sectionTitle: 'Todas las tareas' },
  notes: { title: 'Notas Rápidas', sectionTitle: 'Notas Rápidas' },
  completed: { title: 'Completadas', sectionTitle: 'Tareas completadas' },
  pending: { title: 'Pendientes', sectionTitle: 'Tareas pendientes' },
};
