'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  Group,
  Stack,
  Text,
  Title,
  Badge,
  Table,
  ScrollArea,
  Skeleton,
  Paper,
  SimpleGrid,
  Select,
  RingProgress,
  ThemeIcon,
} from '@mantine/core';
import { LineChart } from '@mantine/charts';
import { useFetch } from '@/hooks/useFetch';
import {
  IconCpu,
  IconDeviceDesktop,
  IconNetwork,
  IconDatabase,
} from '@tabler/icons-react';

/* ── Types ── */
interface ProcessInfo {
  pid: number;
  name: string;
  cmdline: string | null;
  cpu_percent: number;
  mem_rss: number;
  read_bytes: number;
  write_bytes: number;
}

interface MetricResponse {
  timestamp: string;
  cpu: {
    total: number;
    per_core: number[];
    temp: number | null;
    load_1m: number;
    load_5m: number;
    load_15m: number;
  };
  memory: {
    percent: number;
    used_gb: number;
    total_gb: number;
    swap_percent: number;
  };
  disk: {
    read_bps: number;
    write_bps: number;
  };
  network: {
    rx_bps: number;
    tx_bps: number;
    rx_total: number;
    tx_total: number;
  };
  top_processes: ProcessInfo[];
}

/* ── Helpers ── */
function tsToMs(iso: string): number {
  return new Date(iso).getTime();
}

function msToTimeStr(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour12: false });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toFixed(0)} B/s`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB/s`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB/s`;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/* ── Custom Tooltip ── */
const ChartTooltip = ({ active, payload, label, unit }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <Paper withBorder p="xs" radius="md" shadow="md" style={{ minWidth: 'max-content' }}>
      <Text size="xs" fw={700} mb={4} c="dimmed">
        {typeof label === 'number' ? msToTimeStr(label) : label}
      </Text>
      {payload.map((item: any) => (
        <Group key={item.name} gap="xs" wrap="nowrap" align="center">
          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: item.color }} />
          <Text size="xs" fw={500} style={{ whiteSpace: 'nowrap' }}>
            {item.name}:
          </Text>
          <Text size="xs" fw={700} style={{ whiteSpace: 'nowrap' }}>
            {unit === 'bytes'
              ? formatBytes(item.value)
              : unit === 'pct'
              ? `${item.value.toFixed(1)}%`
              : item.value.toFixed(2)}
          </Text>
        </Group>
      ))}
    </Paper>
  );
};

/* ── Shared X axis config ── */
const xAxisProps = {
  type: 'number' as const,
  scale: 'time' as const,
  domain: ['auto' as const, 'auto' as const],
  padding: { left: 20, right: 20 },
  tickFormatter: (val: number) => msToTimeStr(val),
};

/* ── Page ── */
export default function LogsPage() {
  const [limit, setLimit] = useState('100');
  const { data, loading, error, refetch } = useFetch<MetricResponse[]>(
    `/api/v1/metrics/history?limit=${limit}`,
  );

  useEffect(() => {
    const id = setInterval(refetch, 5000);
    return () => clearInterval(id);
  }, [refetch]);

  // Oldest-first for charts
  const sorted = (data ?? []).slice().reverse();
  const latest = data?.[0] ?? null;

  /* ── Chart data ── */
  const cpuMemData = sorted.map((m) => ({
    time: tsToMs(m.timestamp),
    CPU: m.cpu.total,
    Memory: m.memory.percent,
    Swap: m.memory.swap_percent,
  }));

  const diskData = sorted.map((m) => ({
    time: tsToMs(m.timestamp),
    Read: m.disk.read_bps,
    Write: m.disk.write_bps,
  }));

  const networkData = sorted.map((m) => ({
    time: tsToMs(m.timestamp),
    RX: m.network.rx_bps,
    TX: m.network.tx_bps,
  }));

  const loadData = sorted.map((m) => ({
    time: tsToMs(m.timestamp),
    '1m': m.cpu.load_1m,
    '5m': m.cpu.load_5m,
    '15m': m.cpu.load_15m,
  }));

  return (
    <Stack gap="xl">
      {/* Header */}
      <Group justify="space-between" align="flex-end">
        <Stack gap={4}>
          <Title order={2} fw={800}>System Metrics Log</Title>
          <Text size="sm" c="dimmed">
            Historical system metrics collected from the database
          </Text>
        </Stack>
        <Select
          label="Records"
          value={limit}
          onChange={(v) => v && setLimit(v)}
          data={[
            { value: '50', label: 'Last 50' },
            { value: '100', label: 'Last 100' },
            { value: '200', label: 'Last 200' },
            { value: '500', label: 'Last 500' },
          ]}
          w={130}
          size="xs"
        />
      </Group>

      {loading && !data ? (
        <Skeleton height={400} radius="md" />
      ) : (
        <>
          {/* ── Summary Cards ── */}
          {latest && (
            <SimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
              <Card withBorder radius="md" p="md">
                <Group gap="sm" mb="xs">
                  <ThemeIcon variant="light" color="blue" size="lg" radius="md">
                    <IconCpu size={20} />
                  </ThemeIcon>
                  <Text size="sm" fw={600}>CPU</Text>
                </Group>
                <Group justify="space-between" align="flex-end">
                  <div>
                    <Text size="xl" fw={800}>{latest.cpu.total.toFixed(1)}%</Text>
                    <Text size="xs" c="dimmed">
                      {latest.cpu.temp != null ? `${latest.cpu.temp.toFixed(0)}°C` : 'N/A temp'}
                    </Text>
                  </div>
                  <RingProgress
                    size={50}
                    thickness={5}
                    roundCaps
                    sections={[{ value: latest.cpu.total, color: latest.cpu.total > 80 ? 'red' : 'blue' }]}
                  />
                </Group>
              </Card>

              <Card withBorder radius="md" p="md">
                <Group gap="sm" mb="xs">
                  <ThemeIcon variant="light" color="violet" size="lg" radius="md">
                    <IconDeviceDesktop size={20} />
                  </ThemeIcon>
                  <Text size="sm" fw={600}>Memory</Text>
                </Group>
                <Group justify="space-between" align="flex-end">
                  <div>
                    <Text size="xl" fw={800}>{latest.memory.percent.toFixed(1)}%</Text>
                    <Text size="xs" c="dimmed">
                      {latest.memory.used_gb.toFixed(1)} / {latest.memory.total_gb.toFixed(1)} GB
                    </Text>
                  </div>
                  <RingProgress
                    size={50}
                    thickness={5}
                    roundCaps
                    sections={[{ value: latest.memory.percent, color: latest.memory.percent > 80 ? 'red' : 'violet' }]}
                  />
                </Group>
              </Card>

              <Card withBorder radius="md" p="md">
                <Group gap="sm" mb="xs">
                  <ThemeIcon variant="light" color="orange" size="lg" radius="md">
                    <IconDatabase size={20} />
                  </ThemeIcon>
                  <Text size="sm" fw={600}>Disk I/O</Text>
                </Group>
                <div>
                  <Text size="xl" fw={800}>{formatBytes(latest.disk.read_bps)}</Text>
                  <Text size="xs" c="dimmed">
                    Write: {formatBytes(latest.disk.write_bps)}
                  </Text>
                </div>
              </Card>

              <Card withBorder radius="md" p="md">
                <Group gap="sm" mb="xs">
                  <ThemeIcon variant="light" color="teal" size="lg" radius="md">
                    <IconNetwork size={20} />
                  </ThemeIcon>
                  <Text size="sm" fw={600}>Network</Text>
                </Group>
                <div>
                  <Text size="xl" fw={800}>{formatBytes(latest.network.rx_bps)}</Text>
                  <Text size="xs" c="dimmed">
                    TX: {formatBytes(latest.network.tx_bps)}
                  </Text>
                </div>
              </Card>
            </SimpleGrid>
          )}

          {/* ── CPU & Memory Chart ── */}
          <Card withBorder radius="md" p="xl">
            <Group justify="space-between" mb="sm">
              <Title order={4} fw={700}>CPU & Memory Usage (%)</Title>
              <Group gap="md" wrap="nowrap">
                {[
                  { color: '#228be6', label: 'CPU' },
                  { color: '#7950f2', label: 'Memory' },
                  { color: '#be4bdb', label: 'Swap' },
                ].map(({ color, label }) => (
                  <Group key={label} gap={6} wrap="nowrap" align="center">
                    <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                    <Text size="xs" fw={500}>{label}</Text>
                  </Group>
                ))}
              </Group>
            </Group>
            <div style={{ height: 300 }}>
              <LineChart
                h={300}
                data={cpuMemData}
                dataKey="time"
                series={[
                  { name: 'CPU', color: 'blue.6' },
                  { name: 'Memory', color: 'violet.6' },
                  { name: 'Swap', color: 'grape.6' },
                ]}
                curveType="monotone"
                tickLine="none"
                gridAxis="xy"
                xAxisProps={xAxisProps}
                yAxisProps={{ width: 50, domain: [0, 100] }}
                tooltipProps={{
                  content: <ChartTooltip unit="pct" />,
                }}
              />
            </div>
          </Card>

          {/* ── Load Average Chart ── */}
          <Card withBorder radius="md" p="xl">
            <Group justify="space-between" mb="sm">
              <Title order={4} fw={700}>Load Average</Title>
              <Group gap="md" wrap="nowrap">
                {[
                  { color: '#e64980', label: '1m' },
                  { color: '#fd7e14', label: '5m' },
                  { color: '#20c997', label: '15m' },
                ].map(({ color, label }) => (
                  <Group key={label} gap={6} wrap="nowrap" align="center">
                    <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                    <Text size="xs" fw={500}>{label}</Text>
                  </Group>
                ))}
              </Group>
            </Group>
            <div style={{ height: 250 }}>
              <LineChart
                h={250}
                data={loadData}
                dataKey="time"
                series={[
                  { name: '1m', color: 'pink.6' },
                  { name: '5m', color: 'orange.6' },
                  { name: '15m', color: 'teal.6' },
                ]}
                curveType="monotone"
                tickLine="none"
                gridAxis="xy"
                xAxisProps={xAxisProps}
                yAxisProps={{ width: 50 }}
                tooltipProps={{
                  content: <ChartTooltip unit="num" />,
                }}
              />
            </div>
          </Card>

          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {/* ── Disk I/O Chart ── */}
            <Card withBorder radius="md" p="xl">
              <Group justify="space-between" mb="sm">
                <Title order={4} fw={700}>Disk I/O</Title>
                <Group gap="md" wrap="nowrap">
                  {[
                    { color: '#fd7e14', label: 'Read' },
                    { color: '#228be6', label: 'Write' },
                  ].map(({ color, label }) => (
                    <Group key={label} gap={6} wrap="nowrap" align="center">
                      <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                      <Text size="xs" fw={500}>{label}</Text>
                    </Group>
                  ))}
                </Group>
              </Group>
              <div style={{ height: 250 }}>
                <LineChart
                  h={250}
                  data={diskData}
                  dataKey="time"
                  series={[
                    { name: 'Read', color: 'orange.6' },
                    { name: 'Write', color: 'blue.6' },
                  ]}
                  curveType="monotone"
                  tickLine="none"
                  gridAxis="xy"
                  xAxisProps={xAxisProps}
                  yAxisProps={{ width: 80, tickFormatter: (v: number) => formatBytes(v) }}
                  tooltipProps={{
                    content: <ChartTooltip unit="bytes" />,
                  }}
                />
              </div>
            </Card>

            {/* ── Network Chart ── */}
            <Card withBorder radius="md" p="xl">
              <Group justify="space-between" mb="sm">
                <Title order={4} fw={700}>Network I/O</Title>
                <Group gap="md" wrap="nowrap">
                  {[
                    { color: '#12b886', label: 'RX' },
                    { color: '#e64980', label: 'TX' },
                  ].map(({ color, label }) => (
                    <Group key={label} gap={6} wrap="nowrap" align="center">
                      <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                      <Text size="xs" fw={500}>{label}</Text>
                    </Group>
                  ))}
                </Group>
              </Group>
              <div style={{ height: 250 }}>
                <LineChart
                  h={250}
                  data={networkData}
                  dataKey="time"
                  series={[
                    { name: 'RX', color: 'teal.6' },
                    { name: 'TX', color: 'pink.6' },
                  ]}
                  curveType="monotone"
                  tickLine="none"
                  gridAxis="xy"
                  xAxisProps={xAxisProps}
                  yAxisProps={{ width: 80, tickFormatter: (v: number) => formatBytes(v) }}
                  tooltipProps={{
                    content: <ChartTooltip unit="bytes" />,
                  }}
                />
              </div>
            </Card>
          </SimpleGrid>

          {/* ── Top Processes Table ── */}
          {latest && latest.top_processes.length > 0 && (
            <Card withBorder radius="md" p="xl">
              <Title order={4} fw={700} mb="sm">
                Top Processes (Latest Snapshot)
              </Title>
              <ScrollArea>
                <Table verticalSpacing="sm" striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>PID</Table.Th>
                      <Table.Th>Name</Table.Th>
                      <Table.Th>CPU %</Table.Th>
                      <Table.Th>Memory</Table.Th>
                      <Table.Th>Disk Read</Table.Th>
                      <Table.Th>Disk Write</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {latest.top_processes.map((proc) => (
                      <Table.Tr key={proc.pid}>
                        <Table.Td>
                          <Badge variant="light" color="gray" size="sm">{proc.pid}</Badge>
                        </Table.Td>
                        <Table.Td fw={600}>{proc.name}</Table.Td>
                        <Table.Td>
                          <Badge
                            variant="light"
                            color={proc.cpu_percent > 50 ? 'red' : proc.cpu_percent > 20 ? 'orange' : 'green'}
                            size="sm"
                          >
                            {proc.cpu_percent.toFixed(1)}%
                          </Badge>
                        </Table.Td>
                        <Table.Td>{formatSize(proc.mem_rss)}</Table.Td>
                        <Table.Td>{formatSize(proc.read_bytes)}</Table.Td>
                        <Table.Td>{formatSize(proc.write_bytes)}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
            </Card>
          )}

          {/* ── Metric History Table ── */}
          <Paper withBorder radius="md">
            <Title order={4} fw={700} p="md" pb={0}>
              Metric History
            </Title>
            <ScrollArea h={400}>
              <Table verticalSpacing="sm" striped>
                <Table.Thead style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 1 }}>
                  <Table.Tr>
                    <Table.Th>Time</Table.Th>
                    <Table.Th>CPU %</Table.Th>
                    <Table.Th>Mem %</Table.Th>
                    <Table.Th>Load (1m)</Table.Th>
                    <Table.Th>Disk R</Table.Th>
                    <Table.Th>Disk W</Table.Th>
                    <Table.Th>Net RX</Table.Th>
                    <Table.Th>Net TX</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {(data ?? []).map((m, i) => (
                    <Table.Tr key={i}>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        {new Date(m.timestamp).toLocaleString()}
                      </Table.Td>
                      <Table.Td>
                        <Badge
                          variant="light"
                          color={m.cpu.total > 80 ? 'red' : m.cpu.total > 50 ? 'orange' : 'green'}
                          size="sm"
                        >
                          {m.cpu.total.toFixed(1)}%
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Badge
                          variant="light"
                          color={m.memory.percent > 80 ? 'red' : m.memory.percent > 60 ? 'orange' : 'green'}
                          size="sm"
                        >
                          {m.memory.percent.toFixed(1)}%
                        </Badge>
                      </Table.Td>
                      <Table.Td fw={500}>{m.cpu.load_1m.toFixed(2)}</Table.Td>
                      <Table.Td>{formatBytes(m.disk.read_bps)}</Table.Td>
                      <Table.Td>{formatBytes(m.disk.write_bps)}</Table.Td>
                      <Table.Td>{formatBytes(m.network.rx_bps)}</Table.Td>
                      <Table.Td>{formatBytes(m.network.tx_bps)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>
          </Paper>
        </>
      )}

      {error && (
        <Text c="red" size="sm">Error loading metrics: {error}</Text>
      )}
    </Stack>
  );
}
