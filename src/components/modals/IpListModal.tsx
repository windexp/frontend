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

interface AttackerEntry {
  ip: string;
  count: number;
}

interface FirewallStats {
  total_blocks: number;
  unique_ips: number;
  banned_ips: number;
  all_ips: AttackerEntry[];
}

interface Props {
  opened: boolean;
  onClose: () => void;
  firewall: FirewallStats | null;
  title: string;
}

export function IpListModal({ opened, onClose, firewall, title }: Props) {
  if (!firewall) return null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={<Text fw={700} c="dark">{title}</Text>}
      size="xl"
      radius="lg"
    >
      <SimpleGrid cols={3} mb="md">
        {[
          { label: 'Blocks', value: firewall.total_blocks, color: 'red' },
          { label: 'Unique IPs', value: firewall.unique_ips, color: 'orange' },
          { label: 'Banned', value: firewall.banned_ips, color: 'grape' },
        ].map((s) => (
          <Stack key={s.label} gap={4} align="center" style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 0' }}>
            <Text size="xs" c="dimmed">{s.label}</Text>
            <Badge color={s.color} variant="light" size="lg">{s.value.toLocaleString()}</Badge>
          </Stack>
        ))}
      </SimpleGrid>

      <ScrollArea h={360} type="auto">
        <Table highlightOnHover fz="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>IP Address</Table.Th>
              <Table.Th ta="right">Blocks</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {firewall.all_ips.map((entry) => (
              <Table.Tr key={entry.ip}>
                <Table.Td>
                  <Group gap="xs">
                    <Badge color="red" variant="dot" size="sm" />
                    <Text size="sm" ff="monospace">{entry.ip}</Text>
                  </Group>
                </Table.Td>
                <Table.Td ta="right">
                  <Text size="sm" fw={600}>{entry.count}</Text>
                </Table.Td>
              </Table.Tr>
            ))}
            {firewall.all_ips.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={2}>
                  <Text c="dimmed" ta="center" size="sm">No IPs found.</Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </Modal>
  );
}
