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
  it('starts in dark mode and switches to light mode when clicked', () => {
    render(<Home />);

    const main = screen.getByRole('main');
    expect(main).toHaveClass('dark', 'bg-gray-900', 'text-gray-100');
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByText('CSVファイルが開かれていません').parentElement?.parentElement).toHaveClass('bg-gray-100', 'dark:bg-gray-800');
    expect(screen.getByRole('button', { name: '☀️ ライトモード' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '☀️ ライトモード' }));

    expect(main).not.toHaveClass('dark');
    expect(main).toHaveClass('bg-white', 'text-gray-900', '[color-scheme:light]');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(screen.getByText('CSVファイルが開かれていません').parentElement?.parentElement).toHaveClass('bg-gray-100', 'dark:bg-gray-800');
    expect(screen.getByRole('button', { name: '🌙 ダークモード' })).toBeInTheDocument();
  });

  it('switches back to dark mode when clicked again', () => {
    render(<Home />);

    fireEvent.click(screen.getByRole('button', { name: '☀️ ライトモード' }));
    fireEvent.click(screen.getByRole('button', { name: '🌙 ダークモード' }));

    expect(screen.getByRole('main')).toHaveClass('dark', 'bg-gray-900', 'text-gray-100');
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('button', { name: '☀️ ライトモード' })).toBeInTheDocument();
  });
});
