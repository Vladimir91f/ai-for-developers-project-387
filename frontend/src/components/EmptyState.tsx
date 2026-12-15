import { Card, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';

type EmptyStateProps = {
  title?: string;
  children?: ReactNode;
};

/** Нейтральное состояние отсутствия данных: это не ошибка и не предупреждение. */
export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <Card withBorder padding="lg" radius="md" role="status">
      <Stack gap="xs">
        {title ? <Text fw={600}>{title}</Text> : null}
        {children ? <Text c="dimmed">{children}</Text> : null}
      </Stack>
    </Card>
  );
}
