import {
  Alert,
  Button,
  Container,
  Group,
  Loader,
  Modal,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useCallback, useState } from 'react';
import { apiErrorMessage } from '../api/error-message';
import type { Booking } from '../api/generated';
import { adminBookingsCancel, adminBookingsList } from '../api/generated';
import { AdminTabs } from '../components/AdminTabs';
import { EmptyState } from '../components/EmptyState';
import { formatDayAndTime, formatDayHeading, formatDayKey } from '../formatting/time';
import { useLoad } from '../hooks/useLoad';

type BookingGroup = {
  key: string;
  startsAt: string;
  bookings: Booking[];
};

type BookingDay = {
  key: string;
  label: string;
  bookings: Booking[];
};

/** Группирует записи по календарным дням в поясе владельца в хронологическом порядке. */
function groupBookingsByDay(bookings: Booking[], timezone: string): BookingDay[] {
  const days = new Map<string, BookingGroup>();
  const chronological = [...bookings].sort(
    (first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt),
  );

  for (const booking of chronological) {
    const key = formatDayKey(booking.startsAt, timezone);
    let day = days.get(key);

    if (!day) {
      day = {
        key,
        startsAt: booking.startsAt,
        bookings: [],
      };
      days.set(key, day);
    }

    day.bookings.push(booking);
  }

  return [...days.values()].map((day) => ({
    key: day.key,
    label: formatDayHeading(day.startsAt, timezone, day.bookings.length),
    bookings: day.bookings,
  }));
}

/** Админский экран предстоящих записей: список всех типов и отмена с подтверждением. */
export function AdminBookingsPage() {
  const loadBookings = useCallback(async () => adminBookingsList(), []);
  const { state, reload } = useLoad(loadBookings);
  const [pending, setPending] = useState<Booking>();
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const openConfirmation = (booking: Booking): void => {
    setCancelError(null);
    setPending(booking);
  };

  const closeConfirmation = (): void => {
    setPending(undefined);
  };

  /**
   * Отмена после подтверждения. Даже при ошибке список перечитывается:
   * запись могли отменить в другой вкладке, и предстоящие уже изменились.
   */
  const confirmCancellation = async (): Promise<void> => {
    if (!pending) {
      return;
    }

    setCancelling(true);
    setCancelError(null);

    try {
      const result = await adminBookingsCancel({ path: { bookingId: pending.id } });

      if (result.error !== undefined) {
        setCancelError(
          apiErrorMessage(result.error, 'Не удалось отменить запись. Попробуйте ещё раз.'),
        );
      }

      setPending(undefined);
      await reload();
    } catch {
      setCancelError('Не удалось отменить запись. Попробуйте ещё раз.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Container size="lg" py="xl">
      <Stack gap="lg">
        <AdminTabs />

        <Stack gap="xs">
          <Title order={1} size="h2">
            Предстоящие записи
          </Title>

          <Text c="dimmed">
            Все типы встреч в одном списке. Отмена освобождает слот для других гостей.
          </Text>
        </Stack>

        {state.status === 'loading' ? <Loader data-testid="admin-bookings-loader" /> : null}

        {cancelError ? (
          <Alert color="red" title="Не удалось отменить запись">
            {cancelError}
          </Alert>
        ) : null}

        {state.status === 'empty' ||
        state.status === 'error' ||
        (state.status === 'ready' && state.data.bookings.length === 0) ? (
          <EmptyState>Предстоящих записей нет</EmptyState>
        ) : null}

        {state.status === 'ready' && state.data.bookings.length > 0 ? (
          <Stack gap="lg">
            {groupBookingsByDay(state.data.bookings, state.data.timezone).map((day) => (
              <Stack key={day.key} gap="xs">
                <Title order={2} size="h3">
                  {day.label}
                </Title>

                <Table striped withTableBorder aria-label={day.label}>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Гость</Table.Th>
                      <Table.Th>Email</Table.Th>
                      <Table.Th>Тип встречи</Table.Th>
                      <Table.Th>Тема разговора</Table.Th>
                      <Table.Th>Время</Table.Th>
                      <Table.Th />
                    </Table.Tr>
                  </Table.Thead>

                  <Table.Tbody>
                    {day.bookings.map((booking) => (
                      <Table.Tr key={booking.id}>
                        <Table.Td>{booking.guestName}</Table.Td>
                        <Table.Td>{booking.guestEmail}</Table.Td>
                        <Table.Td>{booking.eventTypeTitle}</Table.Td>
                        <Table.Td>{booking.topic}</Table.Td>
                        <Table.Td>
                          {formatDayAndTime(booking.startsAt, state.data.timezone)}
                        </Table.Td>
                        <Table.Td>
                          <Button
                            variant="subtle"
                            color="red"
                            aria-label={`Отменить запись: ${booking.guestName}`}
                            onClick={() => openConfirmation(booking)}
                          >
                            Отменить
                          </Button>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            ))}
          </Stack>
        ) : null}
      </Stack>

      <Modal
        opened={pending !== undefined}
        onClose={closeConfirmation}
        title="Отменить запись?"
        transitionProps={{ duration: 0 }}
      >
        {pending && state.status === 'ready' ? (
          <Stack gap="md">
            <Text>
              Запись «{pending.eventTypeTitle}» гостя {pending.guestName} на{' '}
              {formatDayAndTime(pending.startsAt, state.data.timezone)} будет отменена. Слот снова
              станет свободным.
            </Text>

            <Group justify="flex-end">
              <Button variant="default" onClick={closeConfirmation}>
                Не отменять
              </Button>

              <Button color="red" loading={cancelling} onClick={() => void confirmCancellation()}>
                Отменить запись
              </Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>
    </Container>
  );
}
