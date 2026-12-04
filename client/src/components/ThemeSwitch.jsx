import { THEMES, useTheme } from '../context/ThemeContext.jsx';
import SegmentedControl from './SegmentedControl.jsx';
import Icon from './Icon.jsx';

const icons = { light: 'sun', sepia: 'book', dark: 'moon' };
const names = { light: 'Light theme', sepia: 'Sepia theme', dark: 'Dark theme' };

export default function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  return (
    <SegmentedControl label="Colour theme" value={theme} onChange={setTheme}
      options={THEMES.map((t) => ({ value: t, name: names[t], content: <Icon name={icons[t]} /> }))} />
  );
}
