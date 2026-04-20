'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Code,
  Group,
  Loader,
  Modal,
  ScrollArea,
  Text,
} from '@mantine/core';

interface Props {
  opened: boolean;
  onClose: () => void;
  containerId: string;
  containerName: string;
}

export function ContainerLogsModal({ opened, onClose, containerId, containerName }: Props) {
  const [logs, setLogs] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!opened || !containerId) return;
    setLoading(true);
    setError(null);
    setLogs('');
    fetch(`/api/v1/docker/containers/${containerId}/logs?tail=200`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<{ logs: string }>;
      })
      .then((data) => setLogs(data.logs))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [opened, containerId]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <Text fw={700} c="dark">Logs</Text>
          <Badge color="blue" variant="light" size="sm">{containerName}</Badge>
        </Group>
      }
      size="xl"
      radius="lg"
    >
      {loading && (
        <Group justify="center" py="xl">
          <Loader size="sm" />
        </Group>
      )}
      {error && <Text c="red" size="sm">{error}</Text>}
      {!loading && !error && (
        <ScrollArea h={420} type="auto">
          <Code block style={{ fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {logs || '(no logs)'}
          </Code>
        </ScrollArea>
      )}
    </Modal>
  );
}
