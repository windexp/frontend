'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconAlertCircle,
  IconBrandDocker,
  IconCpu,
  IconFileText,
  IconPlayerPlay,
  IconPlayerStop,
  IconPower,
  IconRefresh,
  IconServer,
} from '@tabler/icons-react';
import { useFetch } from '@/hooks/useFetch';
import { ContainerLogsModal } from '@/components/modals/ContainerLogsModal';

interface ContainerInfo {
  id: string;
  name: string;
  image: string;
  status: string;
  cpu_percent: number;
  mem_percent: number;
  mem_usage_mb: number;
  mem_limit_mb: number;
  net_rx_bytes: number;
  net_tx_bytes: number;
}

interface VMInfo {
  name: string;
  state: string;
  vcpus: number | null;
  max_mem_mb: number | null;
}

type ContainerAction = 'start' | 'stop' | 'restart';
type VMAction = 'start' | 'shutdown' | 'reboot';

const cardStyle = {
  border: '1px solid #f1f5f9',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  background: 'white',
};

function statusColor(status: string): string {
  if (status === 'running') return 'green';
  if (status === 'exited' || status === 'shut off') return 'red';
  return 'yellow';
}

function progressColor(pct: number): string {
  if (pct >= 80) return 'red';
  if (pct >= 60) return 'orange';
  return 'blue';
}

async function postAction(url: string, action: string): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
}

function ContainerCard({
  container,
  onAction,
  inFlight,
  onLogs,
}: {
  container: ContainerInfo;
  onAction: (id: string, action: ContainerAction) => void;
  inFlight: boolean;
  onLogs: (id: string, name: string) => void;
}) {
  return (
    <Card radius="xl" p="xl" className="card-hover" style={cardStyle}>
      <Group justify="space-between" mb="sm">
        <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
          <Text fw={700} size="sm" c="dark.8" truncate>{container.name}</Text>
          <Text size="xs" c="dimmed" truncate>{container.image}</Text>
        </Stack>
        <Badge color={statusColor(container.status)} size="sm" variant="light" style={{ flexShrink: 0 }}>
          {container.status}
        </Badge>
      </Group>

      <Stack gap={8} mb="md">
        <div>
          <Group justify="space-between" mb={4}>
            <Text size="xs" c="dimmed">CPU</Text>
            <Text size="xs" fw={600}>{container.cpu_percent.toFixed(1)}%</Text>
          </Group>
          <Progress value={Math.min(container.cpu_percent, 100)} color={progressColor(container.cpu_percent)} size="sm" radius="xl" />
        </div>
        <div>
          <Group justify="space-between" mb={4}>
            <Text size="xs" c="dimmed">Memory</Text>
            <Text size="xs" fw={600}>
              {container.mem_usage_mb.toFixed(0)} MB
              {container.mem_limit_mb > 0 && container.mem_limit_mb < 500000 && (
                ` / ${container.mem_limit_mb.toFixed(0)} MB`
              )}
            </Text>
          </Group>
          <Progress value={Math.min(container.mem_percent, 100)} color={progressColor(container.mem_percent)} size="sm" radius="xl" />
        </div>
      </Stack>

      <Group gap="xs">
        <Button
          size="xs"
          variant="light"
          color="green"
          leftSection={<IconPlayerPlay size={12} />}
          onClick={() => onAction(container.id, 'start')}
          disabled={inFlight || container.status === 'running'}
        >
          Start
        </Button>
        <Button
          size="xs"
          variant="light"
          color="red"
          leftSection={<IconPlayerStop size={12} />}
          onClick={() => onAction(container.id, 'stop')}
          disabled={inFlight || container.status !== 'running'}
        >
          Stop
        </Button>
        <Button
          size="xs"
          variant="light"
          color="orange"
          leftSection={<IconRefresh size={12} />}
          onClick={() => onAction(container.id, 'restart')}
          disabled={inFlight}
        >
          Restart
        </Button>
        <Button
          size="xs"
          variant="light"
          color="gray"
          leftSection={<IconFileText size={12} />}
          onClick={() => onLogs(container.id, container.name)}
        >
          Logs
        </Button>
      </Group>
    </Card>
  );
}

export default function DockerPage() {
  const {
    data: containers,
    loading: cLoading,
    error: cError,
    refetch: cRefetch,
  } = useFetch<ContainerInfo[]>('/api/v1/docker/containers');

  const {
    data: vms,
    loading: vLoading,
    error: vError,
    refetch: vRefetch,
  } = useFetch<VMInfo[]>('/api/v1/docker/vms');

  const [inFlight, setInFlight] = useState<Set<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedContainer, setSelectedContainer] = useState<{ id: string; name: string } | null>(null);
  const [logsModalOpened, { open: openLogsModal, close: closeLogsModal }] = useDisclosure(false);

  useEffect(() => {
    const id = setInterval(() => {
      cRefetch();
      vRefetch();
    }, 30_000);
    return () => clearInterval(id);
  }, [cRefetch, vRefetch]);

  const handleContainerAction = useCallback(
    async (id: string, action: ContainerAction) => {
      setInFlight((s) => new Set(s).add(id));
      setActionError(null);
      try {
        await postAction(`/api/v1/docker/containers/${id}/action`, action);
        cRefetch();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : String(err));
      } finally {
        setInFlight((s) => {
          const n = new Set(s);
          n.delete(id);
          return n;
        });
      }
    },
    [cRefetch],
  );

  const handleVMAction = useCallback(
    async (name: string, action: VMAction) => {
      setInFlight((s) => new Set(s).add(name));
      setActionError(null);
      try {
        await postAction(`/api/v1/docker/vms/${name}/action`, action);
        vRefetch();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : String(err));
      } finally {
        setInFlight((s) => {
          const n = new Set(s);
          n.delete(name);
          return n;
        });
      }
    },
    [vRefetch],
  );

  const handleOpenLogs = useCallback((id: string, name: string) => {
    setSelectedContainer({ id, name });
    openLogsModal();
  }, [openLogsModal]);

  return (
    <>
      <ContainerLogsModal
        opened={logsModalOpened}
        onClose={closeLogsModal}
        containerId={selectedContainer?.id ?? ''}
        containerName={selectedContainer?.name ?? ''}
      />

      <Stack gap="lg">
        <Group justify="space-between" align="center">
          <Text fw={800} size="xl" c="dark.8" style={{ letterSpacing: '-0.5px' }}>
            VM &amp; Docker
          </Text>
          <Text size="xs" c="dimmed">Auto-refreshes every 30s</Text>
        </Group>

        {actionError && (
          <Alert
            icon={<IconAlertCircle size={16} />}
            color="red"
            radius="lg"
            withCloseButton
            onClose={() => setActionError(null)}
          >
            {actionError}
          </Alert>
        )}

        <Card radius="xl" p="xl" className="card-hover" style={cardStyle}>
          <Group gap="sm" mb="lg">
            <ThemeIcon size={36} radius="md" color="violet" variant="light">
              <IconServer size={18} />
            </ThemeIcon>
            <Text fw={700} size="md" c="dark.8">Virtual Machines</Text>
            {!vLoading && (
              <Badge color="violet" variant="light" size="sm">
                {(vms ?? []).length}
              </Badge>
            )}
          </Group>

          {vError && (
            <Alert icon={<IconAlertCircle size={16} />} color="red" radius="lg" mb="md">
              Failed to load VMs: {vError}
            </Alert>
          )}

          {vLoading ? (
            <Skeleton height={120} radius="lg" />
          ) : (
            <Table fz="sm" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>
                    <Text size="xs" c="dimmed" fw={600}>Name</Text>
                  </Table.Th>
                  <Table.Th>
                    <Text size="xs" c="dimmed" fw={600}>State</Text>
                  </Table.Th>
                  <Table.Th>
                    <Text size="xs" c="dimmed" fw={600}>vCPUs</Text>
                  </Table.Th>
                  <Table.Th>
                    <Text size="xs" c="dimmed" fw={600}>Max RAM</Text>
                  </Table.Th>
                  <Table.Th>
                    <Text size="xs" c="dimmed" fw={600}>Actions</Text>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(vms ?? []).map((vm) => (
                  <Table.Tr key={vm.name}>
                    <Table.Td>
                      <Text size="sm" fw={600} c="dark.7">{vm.name}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={statusColor(vm.state)} size="sm" variant="light">
                        {vm.state}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4}>
                        <IconCpu size={12} color="gray" />
                        <Text size="sm" c="dark.6">{vm.vcpus ?? '—'}</Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dark.6">
                        {vm.max_mem_mb != null ? `${vm.max_mem_mb} MB` : '—'}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs">
                        <Button
                          size="xs"
                          variant="light"
                          color="green"
                          leftSection={<IconPlayerPlay size={12} />}
                          onClick={() => handleVMAction(vm.name, 'start')}
                          disabled={inFlight.has(vm.name) || vm.state === 'running'}
                        >
                          Start
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color="red"
                          leftSection={<IconPower size={12} />}
                          onClick={() => handleVMAction(vm.name, 'shutdown')}
                          disabled={inFlight.has(vm.name) || vm.state !== 'running'}
                        >
                          Shutdown
                        </Button>
                        <Button
                          size="xs"
                          variant="light"
                          color="orange"
                          leftSection={<IconRefresh size={12} />}
                          onClick={() => handleVMAction(vm.name, 'reboot')}
                          disabled={inFlight.has(vm.name)}
                        >
                          Reboot
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
                {(vms ?? []).length === 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={5}>
                      <Text c="dimmed" ta="center" size="sm">No VMs found.</Text>
                    </Table.Td>
                  </Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          )}
        </Card>

        <Card radius="xl" p="xl" className="card-hover" style={cardStyle}>
          <Group gap="sm" mb="lg">
            <ThemeIcon size={36} radius="md" color="blue" variant="light">
              <IconBrandDocker size={18} />
            </ThemeIcon>
            <Text fw={700} size="md" c="dark.8">Containers</Text>
            {!cLoading && (
              <Badge color="blue" variant="light" size="sm">
                {(containers ?? []).length}
              </Badge>
            )}
          </Group>

          {cError && (
            <Alert icon={<IconAlertCircle size={16} />} color="red" radius="lg" mb="md">
              Failed to load containers: {cError}
            </Alert>
          )}

          {cLoading ? (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {[1, 2, 3].map((i) => <Skeleton key={i} height={200} radius="xl" />)}
            </SimpleGrid>
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {(containers ?? []).map((c) => (
                <ContainerCard
                  key={c.id}
                  container={c}
                  onAction={handleContainerAction}
                  inFlight={inFlight.has(c.id)}
                  onLogs={handleOpenLogs}
                />
              ))}
              {(containers ?? []).length === 0 && (
                <Text c="dimmed" size="sm">No containers found.</Text>
              )}
            </SimpleGrid>
          )}
        </Card>
      </Stack>
    </>
  );
}
