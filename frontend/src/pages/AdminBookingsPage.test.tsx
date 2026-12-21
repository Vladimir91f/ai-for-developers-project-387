import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Booking, BookingList } from '../api/generated';
import { adminBookingsCancel, adminBookingsList } from '../api/generated';
import { AdminBookingsPage } from './AdminBookingsPage';

vi.mock('../api/generated', () => ({
  adminBookingsList: vi.fn(),
  adminBookingsCancel: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(adminBookingsList).mockReset();
  vi.mocked(adminBookingsCancel).mockReset();
});

const annaBooking: Booking = {
  id: 'booking-1',
  eventTypeId: 'intro-call',
  eventTypeTitle: 'Знакомство',
  topic: 'Обсудить сроки проекта',
  durationMinutes: 60,
  startsAt: '2026-01-05T06:00:00.000Z',
  endsAt: '2026-01-05T07:00:00.000Z',
  guestName: 'Анна Петрова',
  guestEmail: 'anna@example.com',
  status: 'active',
  createdAt: '2026-01-04T09:00:00.000Z',
};

const ivanBooking: Booking = {
  id: 'booking-2',
  eventTypeId: 'deep-dive',
  eventTypeTitle: 'Разбор задачи',
  topic: 'Разобрать архитектуру',
  durationMinutes: 30,
  startsAt: '2026-01-05T07:00:00.000Z',
  endsAt: '2026-01-05T07:30:00.000Z',
  guestName: 'Иван Петров',
  guestEmail: 'ivan@example.com',
  status: 'active',
  createdAt: '2026-01-04T09:00:00.000Z',
};

const mariaBooking: Booking = {
  id: 'booking-3',
  eventTypeId: 'intro-call',
  eventTypeTitle: 'Знакомство',
  topic: 'Обсудить запуск',
  durationMinutes: 60,
  // 01:30 следующего дня по Москве: группировка должна учитывать пояс владельца.
  startsAt: '2026-01-05T22:30:00.000Z',
  endsAt: '2026-01-05T23:30:00.000Z',
  guestName: 'Мария Смирнова',
  guestEmail: 'maria@example.com',
  status: 'active',
  createdAt: '2026-01-04T09:00:00.000Z',
};

function bookingList(bookings: Booking[]): BookingList {
  return { timezone: 'Europe/Moscow', bookings };
}

function makeBooking(id: string, day: number, index = 0): Booking {
  const startsAt = new Date(Date.UTC(2026, 0, day, 6, index * 30)).toISOString();

  return {
    id,
    eventTypeId: index % 2 === 0 ? 'intro-call' : 'deep-dive',
    eventTypeTitle: index % 2 === 0 ? 'Знакомство' : 'Разбор задачи',
    topic: `Тема ${id}`,
    durationMinutes: 60,
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 60 * 60 * 1000).toISOString(),
    guestName: `Гость ${id}`,
    guestEmail: `${id}@example.com`,
    status: 'active',
    createdAt: '2026-01-04T09:00:00.000Z',
  };
}

function bookingsForDay(day: number, count: number): Booking[] {
  return Array.from({ length: count }, (_, index) =>
    makeBooking(`day-${day}-${index}`, day, index),
  );
}

function renderBookingsPage() {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={['/admin/bookings']}>
        <AdminBookingsPage />
      </MemoryRouter>
    </MantineProvider>,
  );
}

describe('AdminBookingsPage', () => {
  it('показывает пустое состояние, когда предстоящих записей нет', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: bookingList([]),
      error: undefined,
    } as never);

    renderBookingsPage();

    expect(await screen.findByText('Предстоящих записей нет')).toBeDefined();
    expect(screen.getByRole('heading', { level: 1, name: 'Предстоящие записи' })).toBeDefined();

    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Типы встреч',
      'Рабочее время',
      'Предстоящие записи',
    ]);
  });

  it('показывает нейтральное пустое состояние, если загрузка не удалась', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: undefined,
      error: { code: 'INTERNAL_ERROR', message: 'Ошибка сервера.' },
    } as never);

    renderBookingsPage();

    expect(await screen.findByRole('status')).toBeDefined();
    expect(screen.getByText('Предстоящих записей нет')).toBeDefined();
    expect(screen.queryByText('Не удалось загрузить предстоящие записи')).toBeNull();
  });

  it('показывает гостя, email, тип встречи, тему разговора и время в поясе владельца', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: bookingList([annaBooking, ivanBooking]),
      error: undefined,
    } as never);

    renderBookingsPage();

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: '5 января, понедельник · 2 записи',
      }),
    ).toBeDefined();

    const table = within(
      screen.getByRole('table', { name: '5 января, понедельник · 2 записи' }),
    );

    expect(table.getByRole('cell', { name: 'Анна Петрова' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'anna@example.com' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'Знакомство' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'Обсудить сроки проекта' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'Иван Петров' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'Разбор задачи' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'Разобрать архитектуру' })).toBeDefined();

    // Полные дата и время показываются в поясе владельца.
    expect(table.getByRole('cell', { name: 'пн, 5 января, 09:00' })).toBeDefined();
    expect(table.getByRole('cell', { name: 'пн, 5 января, 10:00' })).toBeDefined();
  });

  it('группирует записи по календарным дням в часовом поясе владельца', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: bookingList([annaBooking, ivanBooking, mariaBooking]),
      error: undefined,
    } as never);

    renderBookingsPage();

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: '5 января, понедельник · 2 записи',
      }),
    ).toBeDefined();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: '6 января, вторник · 1 запись',
      }),
    ).toBeDefined();

    const firstDay = within(
      screen.getByRole('table', { name: '5 января, понедельник · 2 записи' }),
    );
    const secondDay = within(screen.getByRole('table', { name: '6 января, вторник · 1 запись' }));

    expect(firstDay.getByRole('cell', { name: 'Анна Петрова' })).toBeDefined();
    expect(firstDay.getByRole('cell', { name: 'Иван Петров' })).toBeDefined();
    expect(firstDay.queryByRole('cell', { name: 'Мария Смирнова' })).toBeNull();

    expect(secondDay.getByRole('cell', { name: 'Мария Смирнова' })).toBeDefined();
    expect(secondDay.getByRole('cell', { name: 'вт, 6 января, 01:30' })).toBeDefined();
    expect(secondDay.queryByRole('cell', { name: 'Анна Петрова' })).toBeNull();
  });

  it('выводит дни и записи внутри дня в хронологическом порядке', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: bookingList([mariaBooking, ivanBooking, annaBooking]),
      error: undefined,
    } as never);

    renderBookingsPage();

    const firstDay = within(
      await screen.findByRole('table', { name: '5 января, понедельник · 2 записи' }),
    );
    const secondDay = within(screen.getByRole('table', { name: '6 января, вторник · 1 запись' }));

    expect(screen.getAllByRole('table').map((table) => table.getAttribute('aria-label'))).toEqual([
      '5 января, понедельник · 2 записи',
      '6 января, вторник · 1 запись',
    ]);
    expect(
      firstDay
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0]?.textContent),
    ).toEqual(['Анна Петрова', 'Иван Петров']);
    expect(secondDay.getByRole('cell', { name: 'Мария Смирнова' })).toBeDefined();
  });

  it('отменяет запись только после подтверждения и убирает её из списка', async () => {
    vi.mocked(adminBookingsList)
      .mockResolvedValueOnce({ data: bookingList([annaBooking]), error: undefined } as never)
      .mockResolvedValueOnce({ data: bookingList([]), error: undefined } as never);
    vi.mocked(adminBookingsCancel).mockResolvedValue({
      data: { ...annaBooking, status: 'cancelled' },
      error: undefined,
    } as never);

    renderBookingsPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Отменить запись: Анна Петрова' }));

    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByText(/Анна Петрова/)).toBeDefined();

    // До подтверждения запрос не отправляется.
    expect(adminBookingsCancel).not.toHaveBeenCalled();

    fireEvent.click(dialog.getByRole('button', { name: 'Отменить запись' }));

    await waitFor(() => {
      expect(adminBookingsCancel).toHaveBeenCalledWith({ path: { bookingId: 'booking-1' } });
    });

    expect(await screen.findByText('Предстоящих записей нет')).toBeDefined();
  });

  it('убирает опустевший день после отмены и оставляет остальные дни', async () => {
    vi.mocked(adminBookingsList)
      .mockResolvedValueOnce({
        data: bookingList([annaBooking, mariaBooking]),
        error: undefined,
      } as never)
      .mockResolvedValueOnce({ data: bookingList([mariaBooking]), error: undefined } as never);
    vi.mocked(adminBookingsCancel).mockResolvedValue({
      data: { ...annaBooking, status: 'cancelled' },
      error: undefined,
    } as never);

    renderBookingsPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Отменить запись: Анна Петрова' }));

    const dialog = within(await screen.findByRole('dialog'));

    // Подтверждение показывает полные дату и время записи в поясе владельца.
    expect(dialog.getByText(/пн, 5 января, 09:00/)).toBeDefined();

    fireEvent.click(dialog.getByRole('button', { name: 'Отменить запись' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { level: 2, name: '5 января, понедельник · 1 запись' }),
      ).toBeNull();
    });

    expect(
      screen.getByRole('heading', { level: 2, name: '6 января, вторник · 1 запись' }),
    ).toBeDefined();
    expect(screen.queryByRole('table', { name: '5 января, понедельник · 1 запись' })).toBeNull();

    const remainingDay = within(
      screen.getByRole('table', { name: '6 января, вторник · 1 запись' }),
    );

    expect(remainingDay.getByRole('cell', { name: 'Мария Смирнова' })).toBeDefined();
  });

  it('обновляет счётчик и склонение после отмены одной из нескольких записей дня', async () => {
    vi.mocked(adminBookingsList)
      .mockResolvedValueOnce({
        data: bookingList([annaBooking, ivanBooking, mariaBooking]),
        error: undefined,
      } as never)
      .mockResolvedValueOnce({
        data: bookingList([ivanBooking, mariaBooking]),
        error: undefined,
      } as never);
    vi.mocked(adminBookingsCancel).mockResolvedValue({
      data: { ...annaBooking, status: 'cancelled' },
      error: undefined,
    } as never);

    renderBookingsPage();

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: '5 января, понедельник · 2 записи',
      }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Отменить запись: Анна Петрова' }));

    const dialog = within(await screen.findByRole('dialog'));

    fireEvent.click(dialog.getByRole('button', { name: 'Отменить запись' }));

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: '5 января, понедельник · 1 запись',
      }),
    ).toBeDefined();
    expect(screen.getByRole('table', { name: '5 января, понедельник · 1 запись' })).toBeDefined();
    expect(
      screen.getByRole('heading', { level: 2, name: '6 января, вторник · 1 запись' }),
    ).toBeDefined();
    expect(screen.getByRole('table', { name: '6 января, вторник · 1 запись' })).toBeDefined();
    expect(screen.queryByRole('cell', { name: 'Анна Петрова' })).toBeNull();
    expect(screen.getByRole('cell', { name: 'Иван Петров' })).toBeDefined();
  });

  it('показывает счётчик записей с правильным русским склонением', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: bookingList([
        ...bookingsForDay(5, 1),
        ...bookingsForDay(6, 2),
        ...bookingsForDay(7, 5),
        ...bookingsForDay(8, 11),
        ...bookingsForDay(9, 21),
        ...bookingsForDay(10, 22),
      ]),
      error: undefined,
    } as never);

    renderBookingsPage();

    const expectedHeadings = [
      '5 января, понедельник · 1 запись',
      '6 января, вторник · 2 записи',
      '7 января, среда · 5 записей',
      '8 января, четверг · 11 записей',
      '9 января, пятница · 21 запись',
      '10 января, суббота · 22 записи',
    ];

    for (const heading of expectedHeadings) {
      expect(await screen.findByRole('heading', { level: 2, name: heading })).toBeDefined();
      expect(screen.getByRole('table', { name: heading })).toBeDefined();
    }
  });

  it('закрывает подтверждение без отмены записи', async () => {
    vi.mocked(adminBookingsList).mockResolvedValue({
      data: bookingList([annaBooking]),
      error: undefined,
    } as never);

    renderBookingsPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Отменить запись: Анна Петрова' }));

    const dialog = within(await screen.findByRole('dialog'));

    fireEvent.click(dialog.getByRole('button', { name: 'Не отменять' }));

    expect(adminBookingsCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('cell', { name: 'Анна Петрова' })).toBeDefined();
  });

  it('показывает запасное сообщение, если сервер вернул ошибку отмены без текста', async () => {
    vi.mocked(adminBookingsList)
      .mockResolvedValueOnce({ data: bookingList([annaBooking]), error: undefined } as never)
      .mockResolvedValueOnce({ data: bookingList([annaBooking]), error: undefined } as never);
    vi.mocked(adminBookingsCancel).mockResolvedValue({
      data: undefined,
      error: {},
    } as never);

    renderBookingsPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Отменить запись: Анна Петрова' }));

    const dialog = within(await screen.findByRole('dialog'));

    fireEvent.click(dialog.getByRole('button', { name: 'Отменить запись' }));

    expect(await screen.findByText('Не удалось отменить запись')).toBeDefined();
    expect(screen.getByText('Не удалось отменить запись. Попробуйте ещё раз.')).toBeDefined();
  });

  it('показывает ошибку, когда запись уже отменена, и обновляет список', async () => {
    vi.mocked(adminBookingsList)
      .mockResolvedValueOnce({ data: bookingList([annaBooking]), error: undefined } as never)
      .mockResolvedValueOnce({ data: bookingList([]), error: undefined } as never);
    vi.mocked(adminBookingsCancel).mockResolvedValue({
      data: undefined,
      error: {
        code: 'BOOKING_ALREADY_CANCELLED',
        message: 'Запись уже отменена. Слот свободен для нового гостя.',
      },
    } as never);

    renderBookingsPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Отменить запись: Анна Петрова' }));

    const dialog = within(await screen.findByRole('dialog'));

    fireEvent.click(dialog.getByRole('button', { name: 'Отменить запись' }));

    expect(await screen.findByText('Не удалось отменить запись')).toBeDefined();
    expect(screen.getByText('Запись уже отменена. Слот свободен для нового гостя.')).toBeDefined();
    expect(await screen.findByText('Предстоящих записей нет')).toBeDefined();
  });
});
