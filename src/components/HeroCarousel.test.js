import { render, screen, act } from '@testing-library/react';
import HeroCarousel from './HeroCarousel';

afterEach(() => {
  jest.useRealTimers();
});

test('défile tout seul et revient à la première image', () => {
  jest.useFakeTimers();

  render(
    <HeroCarousel
      images={['une.png', { src: 'deux.png', caption: 'La deuxième' }]}
      interval={1000}
    />
  );

  // Légende par défaut quand l'image est passée en simple chaîne.
  expect(screen.getByText('pièce à conviction n°1')).toBeInTheDocument();

  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByText('La deuxième')).toBeInTheDocument();

  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByText('pièce à conviction n°1')).toBeInTheDocument();
});

test('une seule image : rien ne défile', () => {
  jest.useFakeTimers();

  render(<HeroCarousel images={['seule.png']} interval={1000} />);

  expect(jest.getTimerCount()).toBe(0);

  act(() => jest.advanceTimersByTime(5000));
  expect(screen.getByText('pièce à conviction n°1')).toBeInTheDocument();
});

test('ne rend rien sans image', () => {
  const { container } = render(<HeroCarousel images={[]} />);
  expect(container).toBeEmptyDOMElement();
});
