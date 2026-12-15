import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { eventTypesList } from '../api/generated';
import { BookPage } from './BookPage';

vi.mock('../api/generated', () => ({
  eventTypesList: vi.fn(),
  adminEventTypesCreate: vi.fn(),
}));

function renderBookPage() {
  return render(
    <MantineProvider>
      <MemoryRouter>
        <BookPage />
      </MemoryRouter>
    </MantineProvider>,
  );
}

describe('BookPage', () => {
  it('показывает пустое состояние, когда владелец не создал типы встреч', async () => {
    vi.mocked(eventTypesList).mockResolvedValue({ data: [], error: undefined } as never);

    renderBookPage();

    expect(await screen.findByText('Пока нет типов встреч')).toBeDefined();
    expect(screen.getByRole('heading', { level: 1, name: 'Запись' })).toBeDefined();
  });

  it('показывает нейтральное пустое состояние, если данные не пришли без ошибки', async () => {
    vi.mocked(eventTypesList).mockResolvedValue({
      data: undefined,
      error: undefined,
    } as never);

    renderBookPage();

    expect(await screen.findByRole('status')).toBeDefined();
    expect(screen.getByText('Пока нет типов встреч')).toBeDefined();
    expect(screen.queryByText('Не удалось загрузить типы встреч')).toBeNull();
  });

  it('не показывает красную ошибку, если загрузка не удалась', async () => {
    vi.mocked(eventTypesList).mockResolvedValue({
      data: undefined,
      error: { code: 'INTERNAL_ERROR', message: 'Ошибка сервера.' },
    } as never);

    renderBookPage();

    expect(await screen.findByText('Пока нет типов встреч')).toBeDefined();
    expect(screen.queryByText('Не удалось загрузить типы встреч')).toBeNull();
    expect(screen.queryByText('Обновите страницу и попробуйте ещё раз.')).toBeNull();
  });

  it('показывает название, описание, длительность и ведёт на запись', async () => {
    vi.mocked(eventTypesList).mockResolvedValue({
      data: [
        {
          id: 'intro-call',
          title: 'Знакомство',
          description: 'Короткий созвон, чтобы обсудить задачу.',
          durationMinutes: 30,
        },
      ],
      error: undefined,
    } as never);

    renderBookPage();

    expect(await screen.findByRole('heading', { level: 3, name: 'Знакомство' })).toBeDefined();
    expect(screen.getByText('Короткий созвон, чтобы обсудить задачу.')).toBeDefined();
    expect(screen.getByText('30 мин')).toBeDefined();

    const link = screen.getByRole('link', { name: 'Записаться' });

    expect(link.getAttribute('href')).toBe('/book/intro-call');
  });
});
