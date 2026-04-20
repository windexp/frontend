'use client';

import {
  Badge,
  Group,
  Modal,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';

interface PathEntry {
  path: string;
  count: number;
}

interface NginxStats {
  total_requests: number;
  status_2xx: number;
  status_4xx: number;
  status_5xx: number;
  top_paths: PathEntry[];
  top_paths_4xx: PathEntry[];
  top_paths_5xx: PathEntry[];
}

interface Props {
  opened: boolean;
  onClose: () => void;
  stats: NginxStats | null;
}

function PathTable({ paths, color }: { paths: PathEntry[]; color: string }) {
  return (
    <Table highlightOnHover fz="xs">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Path</Table.Th>
          <Table.Th ta="right">Count</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {paths.slice(0, 10).map((p) => (
          <Table.Tr key={p.path}>
            <Table.Td>
              <Text size="xs" ff="monospace" truncate style={{ maxWidth: 280 }}>
                {p.path}
              </Text>
            </Table.Td>
            <Table.Td ta="right">
              <Badge color={color} variant="light" size="xs">{p.count}</Badge>
            </Table.Td>
          </Table.Tr>
        ))}
        {paths.length === 0 && (
          <Table.Tr>
            <Table.Td colSpan={2}>
              <Text c="dimmed" ta="center" size="xs">No data.</Text>
            </Table.Td>
          </Table.Tr>
        )}
      </Table.Tbody>
    </Table>
  );
}

export function NginxDetailModal({ opened, onClose, stats }: Props) {
  if (!stats) return null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={<Text fw={700} c="dark">Nginx Details (24h)</Text>}
      size="xl"
      radius="lg"
    >
      <SimpleGrid cols={3} mb="md">
        {[
          { label: '2xx', value: stats.status_2xx, color: 'green' },
          { label: '4xx', value: stats.status_4xx, color: 'orange' },
          { label: '5xx', value: stats.status_5xx, color: 'red' },
        ].map((s) => (
          <Stack key={s.label} gap={4} align="center" style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 0' }}>
            <Text size="xs" c="dimmed">{s.label}</Text>
            <Badge color={s.color} variant="light" size="lg">{s.value.toLocaleString()}</Badge>
          </Stack>
        ))}
      </SimpleGrid>

      <ScrollArea h={360} type="auto">
        <Stack gap="md">
          <div>
            <Group gap="xs" mb={6}>
              <Badge color="blue" variant="dot" />
              <Text size="sm" fw={600} c="dark">Top Paths</Text>
            </Group>
            <PathTable paths={stats.top_paths} color="blue" />
          </div>
          <div>
            <Group gap="xs" mb={6}>
              <Badge color="orange" variant="dot" />
              <Text size="sm" fw={600} c="dark">Top 4xx Paths</Text>
            </Group>
            <PathTable paths={stats.top_paths_4xx} color="orange" />
          </div>
          <div>
            <Group gap="xs" mb={6}>
              <Badge color="red" variant="dot" />
              <Text size="sm" fw={600} c="dark">Top 5xx Paths</Text>
            </Group>
            <PathTable paths={stats.top_paths_5xx} color="red" />
          </div>
        </Stack>
      </ScrollArea>
    </Modal>
  );
}
