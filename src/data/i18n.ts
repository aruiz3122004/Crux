import type { Difficulty, Language } from '../types/crossword';

export interface UIStrings {
  appName: string;
  continuePlaying: string;
  resumeButton: string;
  filterAll: string;
  difficultyLabel: Record<Difficulty, string>;
  wordsCount: (count: number) => string;
  completedTag: string;
  backToThemes: string;
  across: string;
  down: string;
  acrossSingle: string;
  downSingle: string;
  definitions: string;
  hideDefinitions: string;
  switchDirection: string;
  resetGrid: string;
  resetConfirmTitle: string;
  resetConfirmBody: string;
  cancel: string;
  confirmReset: string;
  victoryTitle: string;
  metricWords: string;
  metricTime: string;
  nextLevel: string;
  playAgain: string;
  allThemesButton: string;
  languageSwitchAria: string;
  themeToggleLight: string;
  themeToggleDark: string;
  soundOn: string;
  soundOff: string;
  shufflePuzzle: string;
  keyboardToggle: string;
  installApp: string;
  installIOS: string;
  iosModalTitle: string;
  iosModalStep1: string;
  iosModalStep2: string;
  close: string;
  offlineBanner: string;
  prevWordAria: string;
  nextWordAria: string;
  backspaceAria: string;
  zoomInAria: string;
  zoomOutAria: string;
  dirShortAcross: string;
  dirShortDown: string;
  correctLabel: string;
  incorrectLabel: string;
  menuAria: string;
  closeMenuAria: string;
  backToThemesFull: string;
  languageLabel: string;
  darkModeShort: string;
  lightModeShort: string;
}

export const TRANSLATIONS: Record<Language, UIStrings> = {
  es: {
    appName: 'Crux',
    continuePlaying: 'Continuar',
    resumeButton: 'Abrir',
    filterAll: 'Todos',
    difficultyLabel: {
      1: 'Fácil',
      2: 'Medio',
      3: 'Avanzado',
    },
    wordsCount: (n) => `${n} palabras`,
    completedTag: '100%',
    backToThemes: 'Temas',
    across: 'Horizontales',
    down: 'Verticales',
    acrossSingle: 'Horizontal',
    downSingle: 'Vertical',
    definitions: 'Definiciones',
    hideDefinitions: 'Cerrar',
    switchDirection: 'Dirección',
    resetGrid: 'Reiniciar',
    resetConfirmTitle: '¿Reiniciar crucigrama?',
    resetConfirmBody: 'Se borrarán las letras escritas en esta cuadrícula.',
    cancel: 'Cancelar',
    confirmReset: 'Reiniciar',
    victoryTitle: 'Completado',
    metricWords: 'Palabras',
    metricTime: 'Tiempo',
    nextLevel: 'Siguiente nivel',
    playAgain: 'Repetir',
    allThemesButton: 'Temas',
    languageSwitchAria: 'Cambiar idioma a inglés',
    themeToggleLight: 'Modo claro',
    themeToggleDark: 'Modo oscuro',
    soundOn: 'Silenciar',
    soundOff: 'Activar sonido',
    shufflePuzzle: 'Nuevo crucigrama aleatorio',
    keyboardToggle: 'Teclado',
    installApp: 'Instalar',
    installIOS: 'Instalar',
    iosModalTitle: 'Instalar en iOS',
    iosModalStep1: '1. Pulsa Compartir en Safari.',
    iosModalStep2: '2. Elige «Añadir a pantalla de inicio».',
    close: 'Cerrar',
    offlineBanner: 'Sin conexión · Progreso guardado localmente',
    prevWordAria: 'Definición anterior',
    nextWordAria: 'Siguiente definición',
    backspaceAria: 'Borrar letra',
    zoomInAria: 'Acercar cuadrícula',
    zoomOutAria: 'Alejar cuadrícula',
    dirShortAcross: 'H',
    dirShortDown: 'V',
    correctLabel: 'Correcta',
    incorrectLabel: 'Incorrecta',
    menuAria: 'Abrir menú',
    closeMenuAria: 'Cerrar menú',
    backToThemesFull: 'Volver a temas',
    languageLabel: 'Idioma',
    darkModeShort: 'Oscuro',
    lightModeShort: 'Claro',
  },
  en: {
    appName: 'Crux',
    continuePlaying: 'Continue',
    resumeButton: 'Open',
    filterAll: 'All',
    difficultyLabel: {
      1: 'Easy',
      2: 'Medium',
      3: 'Hard',
    },
    wordsCount: (n) => `${n} words`,
    completedTag: '100%',
    backToThemes: 'Themes',
    across: 'Across',
    down: 'Down',
    acrossSingle: 'Across',
    downSingle: 'Down',
    definitions: 'Definitions',
    hideDefinitions: 'Close',
    switchDirection: 'Direction',
    resetGrid: 'Reset',
    resetConfirmTitle: 'Reset crossword?',
    resetConfirmBody: 'All letters entered in this grid will be cleared.',
    cancel: 'Cancel',
    confirmReset: 'Reset',
    victoryTitle: 'Completed',
    metricWords: 'Words',
    metricTime: 'Time',
    nextLevel: 'Next level',
    playAgain: 'Play again',
    allThemesButton: 'Themes',
    languageSwitchAria: 'Switch language to Spanish',
    themeToggleLight: 'Light mode',
    themeToggleDark: 'Dark mode',
    soundOn: 'Mute',
    soundOff: 'Enable sound',
    shufflePuzzle: 'New random crossword',
    keyboardToggle: 'Keyboard',
    installApp: 'Install',
    installIOS: 'Install',
    iosModalTitle: 'Install on iOS',
    iosModalStep1: '1. Tap Share in Safari.',
    iosModalStep2: '2. Choose "Add to Home Screen".',
    close: 'Close',
    offlineBanner: 'Offline · Progress saved locally',
    prevWordAria: 'Previous definition',
    nextWordAria: 'Next definition',
    backspaceAria: 'Delete letter',
    zoomInAria: 'Zoom in grid',
    zoomOutAria: 'Zoom out grid',
    dirShortAcross: 'A',
    dirShortDown: 'D',
    correctLabel: 'Correct',
    incorrectLabel: 'Incorrect',
    menuAria: 'Open menu',
    closeMenuAria: 'Close menu',
    backToThemesFull: 'Back to themes',
    languageLabel: 'Language',
    darkModeShort: 'Dark',
    lightModeShort: 'Light',
  },
};
