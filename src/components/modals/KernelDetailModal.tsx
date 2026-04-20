'use client';

import {
  Badge,
  Group,
  Modal,
  ScrollArea,
  Stack,
  Table,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { IconCheck, IconX } from '@tabler/icons-react';

interface DkmsEntry {
  module: string;
  version: string;
  kernel: string;
  status: string;
}

interface KernelInfo {
  current_kernel: string;
  available_kernels: string[];
  dkms_status: DkmsEntry[];
  r8125_loaded: boolean;
  r8125_driver_version: string;
}

interface Props {
  opened: boolean;
  onClose: () => void;
  info: KernelInfo | null;
}

export function KernelDetailModal({ opened, onClose, info }: Props) {
  if (!info) return null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={<Text fw={700} c="dark">Kernel & Driver Details</Text>}
      size="lg"
      radius="lg"
    >
      <ScrollArea h={480} type="auto">
        <Stack gap="lg">
          <Stack gap={6}>
            <Text size="sm" fw={600} c="slate">Current Kernel</Text>
            <Text size="sm" ff="monospace" c="dark">{info.current_kernel}</Text>
          </Stack>

          <Stack gap={6}>
            <Text size="sm" fw={600} c="slate">r8125 Driver</Text>
            <Group gap="xs">
              <ThemeIcon
                size={20}
                radius="xl"
                color={info.r8125_loaded ? 'green' : 'red'}
                variant="light"
              >
                {info.r8125_loaded ? <IconCheck size={12} /> : <IconX size={12} />}
              </ThemeIcon>
              <Text size="sm" c="dark">
                {info.r8125_loaded
                  ? `Loaded — v${info.r8125_driver_version}`
                  : 'Not loaded'}
              </Text>
            </Group>
          </Stack>

          {info.available_kernels.length > 0 && (
            <Stack gap={6}>
              <Text size="sm" fw={600} c="slate">Available Kernel Updates</Text>
              {info.available_kernels.map((k) => (
                <Badge key={k} color="orange" variant="light" size="sm">{k}</Badge>
              ))}
            </Stack>
          )}

          <Stack gap={6}>
            <Text size="sm" fw={600} c="slate">DKMS Status</Text>
            {info.dkms_status.length === 0 ? (
              <Text size="sm" c="dimmed">No DKMS modules.</Text>
            ) : (
              <Table fz="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Module</Table.Th>
                    <Table.Th>Version</Table.Th>
                    <Table.Th>Kernel</Table.Th>
                    <Table.Th>Status</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {info.dkms_status.map((d) => (
                    <Table.Tr
                      key={`${d.module}-${d.version}-${d.kernel}`}
                      bg={d.kernel === info.current_kernel ? 'rgba(81, 45, 168, 0.05)' : undefined}
                    >
                      <Table.Td fw={d.kernel === info.current_kernel ? 600 : 400}>{d.module}</Table.Td>
                      <Table.Td>{d.version}</Table.Td>
                      <Table.Td>
                        <Text size="xs" ff="monospace" c={d.kernel === info.current_kernel ? 'indigo' : 'dimmed'}>
                          {d.kernel}
                          {d.kernel === info.current_kernel && ' (active)'}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge
                          color={d.status === 'installed' ? 'green' : 'orange'}
                          variant="light"
                          size="xs"
                        >
                          {d.status}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Stack>
        </Stack>
      </ScrollArea>
    </Modal>
  );
}
