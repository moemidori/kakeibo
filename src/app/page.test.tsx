import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Home from './page';

vi.mock('recharts', () => {
  const MockChart = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  const MockElement = () => null;
  return {
    BarChart: MockChart,
    Bar: MockElement,
    XAxis: MockElement,
    YAxis: MockElement,
    Tooltip: MockElement,
    Legend: MockElement,
    ResponsiveContainer: MockChart,
    PieChart: MockChart,
    Pie: MockChart,
    Cell: MockElement,
  };
});

describe('dark mode toggle', () => {
  it('starts in light mode and switches to dark mode when clicked', () => {
    render(<Home />);

    const main = screen.getByRole('main');
    expect(main).toHaveClass('bg-white', 'text-gray-900');
    expect(screen.getByRole('button', { name: '🌙 ダークモード' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '🌙 ダークモード' }));

    expect(main).toHaveClass('bg-gray-900', 'text-gray-100');
    expect(screen.getByRole('button', { name: '☀️ ライトモード' })).toBeInTheDocument();
  });

  it('switches back to light mode when clicked again', () => {
    render(<Home />);

    fireEvent.click(screen.getByRole('button', { name: '🌙 ダークモード' }));
    fireEvent.click(screen.getByRole('button', { name: '☀️ ライトモード' }));

    expect(screen.getByRole('main')).toHaveClass('bg-white', 'text-gray-900');
    expect(screen.getByRole('button', { name: '🌙 ダークモード' })).toBeInTheDocument();
  });
});
