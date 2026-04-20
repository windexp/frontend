'use client';

import { useState } from 'react';
import {
  Badge,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  ThemeIcon,
  ActionIcon,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconCpu,
  IconDatabase,
  IconShield,
  IconWorldWww,
  IconCpu2,
  IconNetwork,
  IconChevronRight,
  IconCheck,
  IconX,
  IconAlertTriangle,
  IconRobot,
} from '@tabler/icons-react';
import { useMetricsSocket } from '@/hooks/useMetricsSocket';
import { useFetch } from '@/hooks/useFetch';
import { IpListModal } from '@/components/modals/IpListModal';
import { NginxDetailModal } from '@/components/modals/NginxDetailModal';
import { KernelDetailModal } from '@/components/modals/KernelDetailModal';
import { AIAnalysisModal } from '@/components/modals/AIAnalysisModal';

interface DiskPartition {
  device: string;
  label: string;
  mountpoint: string;
  total_gb: number;
  used_gb: number;
  free_gb: number;
  percent: number;
}

interface AttackerEntry {
  ip: string;
  count: number;
}

interface FirewallStats {
  total_blocks: number;
  unique_ips: number;
  banned_ips: number;
  top_attackers: AttackerEntry[];
  all_ips: AttackerEntry[];
}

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

interface KernelInfo {
  current_kernel: string;
  available_kernels: string[];
  dkms_status: { module: string; version: string; kernel: string; status: string }[];
  r8125_loaded: boolean;
  r8125_driver_version: string;
}

interface NetworkInterface {
  name: string;
  type: string;
  state: string;
  is_up: boolean;
  driver: string;
  driver_version: string;
}

interface AIFirewallSummary {
  status: string;
  blocked_count: number;
  real_threats: number;
  message: string;
}

interface AINginxSummary {
  status: string;
  total_requests: number;
  error_rate: number;
  message: string;
}

interface AIAnalysisReport {
  threat_level: string;
  threat_score: number;
  summary: string;
  firewall_summary: AIFirewallSummary;
  nginx_summary: AINginxSummary;
  key_findings: string[];
  recommendations: string[];
  notable_ips: { ip: string; threat_type: string; risk: string; reason: string }[];
  detailed_analysis: string;
  analysis_time: string;
  model_used: string;
  trend: string | null;
  trend_details: string | null;
}

interface AILatestResponse {
  available: boolean;
  report: AIAnalysisReport | null;
}

interface AIReportsResponse {
  reports: AIAnalysisReport[];
  total: number;
}

interface AIStatusResponse {
  available: boolean;
  is_running: boolean;
  last_run: string | null;
  last_error: string | null;
  reports_count: number;
  api_keys_count: number;
  current_key_index: number;
}

function progressColor(pct: number): string {
  if (pct >= 80) return 'red';
  if (pct >= 60) return 'orange';
  return 'green';
}

function fmtBps(bps: number): string {
  if (bps >= 1_000_000) return `${(bps / 1_000_000).toFixed(1)} MB/s`;
  return `${(bps / 1_000).toFixed(1)} KB/s`;
}

const cardStyle = {
  border: '1px solid #f1f5f9',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  background: 'white',
};

const THREAT_COLORS: Record<string, string> = {
  NONE: 'gray', LOW: 'green', MEDIUM: 'yellow', HIGH: 'orange', CRITICAL: 'red',
};
const THREAT_LABELS: Record<string, string> = {
  NONE: '안전', LOW: '낮음', MEDIUM: '주의', HIGH: '경고', CRITICAL: '위험',
};
const TREND_LABELS: Record<string, string> = {
  improving: '↑ 개선', stable: '→ 안정', worsening: '↓ 악화',
};
const TREND_COLORS: Record<string, string> = {
  improving: 'green', stable: 'gray', worsening: 'red',
};

function SectionCard({
  icon,
  iconColor,
  title,
  children,
  onExpand,
  rightSection,
}: {
  icon: React.ReactNode;
  iconColor: string;
  title: string;
  children: React.ReactNode;
  onExpand?: () => void;
  rightSection?: React.ReactNode;
}) {
  return (
    <Card radius="xl" p="xl" className="card-hover" style={cardStyle}>
      <Group justify="space-between" mb="md">
        <Group gap="sm">
          <ThemeIcon size={36} radius="md" color={iconColor} variant="light">
            {icon}
          </ThemeIcon>
          <Text fw={700} size="md" c="dark.8">{title}</Text>
        </Group>
        <Group gap="xs">
          {rightSection}
          {onExpand && (
            <Tooltip label="Details">
              <ActionIcon variant="subtle" color="gray" onClick={onExpand}>
                <IconChevronRight size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Group>
      {children}
    </Card>
  );
}

function StatRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Group justify="space-between" py={2}>
      <Text size="sm" c="dimmed">{label}</Text>
      <Group gap={4}>
        <Text size="sm" fw={600} c="dark.7">{value}</Text>
        {sub && <Text size="xs" c="dimmed">{sub}</Text>}
      </Group>
    </Group>
  );
}

export default function DashboardPage() {
  const { metrics } = useMetricsSocket();

  const { data: disks, loading: diskLoading } = useFetch<DiskPartition[]>('/api/v1/system/disk-usage');
  const { data: firewall, loading: fwLoading } = useFetch<FirewallStats>('/api/v1/security/firewall');
  const { data: nginx, loading: nginxLoading } = useFetch<NginxStats>('/api/v1/security/nginx');
  const { data: kernel, loading: kernelLoading } = useFetch<KernelInfo>('/api/v1/system/kernel');
  const { data: ifaces, loading: ifaceLoading } = useFetch<NetworkInterface[]>('/api/v1/system/network');

  const [ipModalOpened, { open: openIpModal, close: closeIpModal }] = useDisclosure(false);
  const [nginxModalOpened, { open: openNginxModal, close: closeNginxModal }] = useDisclosure(false);
  const [kernelModalOpened, { open: openKernelModal, close: closeKernelModal }] = useDisclosure(false);
  const [aiModalOpened, { open: openAIModal, close: closeAIModal }] = useDisclosure(false);

  const { data: aiLatest } = useFetch<AILatestResponse>('/api/v1/ai/reports/latest');
  const { data: aiReports } = useFetch<AIReportsResponse>('/api/v1/ai/reports');
  const { data: aiStatus } = useFetch<AIStatusResponse>('/api/v1/ai/status');
  const [analyzingAI, setAnalyzingAI] = useState(false);

  const handleAnalyze = async () => {
    setAnalyzingAI(true);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/v1/ai/analyze`, { method: 'POST' });
    } finally {
      setAnalyzingAI(false);
    }
  };

  const isLoading = metrics === null;

  return (
    <>
      <IpListModal
        opened={ipModalOpened}
        onClose={closeIpModal}
        firewall={firewall ?? null}
        title="All Blocked IPs"
      />
      <NginxDetailModal
        opened={nginxModalOpened}
        onClose={closeNginxModal}
        stats={nginx ?? null}
      />
      <KernelDetailModal
        opened={kernelModalOpened}
        onClose={closeKernelModal}
        info={kernel ?? null}
      />
      <AIAnalysisModal
        opened={aiModalOpened}
        onClose={closeAIModal}
        report={aiLatest?.report ?? null}
        reports={aiReports?.reports ?? []}
        status={aiStatus ?? null}
        onAnalyze={handleAnalyze}
        analyzing={analyzingAI}
      />

      <Stack gap="lg">
        <Group justify="space-between" align="center">
          <Text fw={800} size="xl" c="dark.8" style={{ letterSpacing: '-0.5px' }}>
            System Dashboard
          </Text>
          <Group gap="sm">
            {aiLatest?.report && (
              <Badge
                color={THREAT_COLORS[aiLatest.report.threat_level] ?? 'gray'}
                variant="light"
                size="sm"
              >
                AI: {THREAT_LABELS[aiLatest.report.threat_level] ?? aiLatest.report.threat_level}
              </Badge>
            )}
            <Tooltip label="AI 보안 분석">
              <ActionIcon
                variant={aiLatest?.report ? 'light' : 'subtle'}
                color={aiLatest?.report ? (THREAT_COLORS[aiLatest.report.threat_level] ?? 'blue') : 'blue'}
                onClick={openAIModal}
              >
                <IconRobot size={16} />
              </ActionIcon>
            </Tooltip>
            <Text size="xs" c="dimmed">Auto-refreshes via WebSocket</Text>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="lg">
          {/* 1. System Usage */}
          <SectionCard icon={<IconCpu size={18} />} iconColor="blue" title="System Usage">
            {isLoading ? (
              <Skeleton height={120} radius="md" />
            ) : (
              <Stack gap={10}>
                <div>
                  <Group justify="space-between" mb={4}>
                    <Text size="xs" c="dimmed">CPU</Text>
                    <Text size="xs" fw={600}>{metrics.cpu.total.toFixed(1)}%</Text>
                  </Group>
                  <Progress value={metrics.cpu.total} color={progressColor(metrics.cpu.total)} size="sm" radius="xl" />
                </div>
                <div>
                  <Group justify="space-between" mb={4}>
                    <Text size="xs" c="dimmed">Memory</Text>
                    <Text size="xs" fw={600}>
                      {metrics.memory.used_gb.toFixed(1)} / {metrics.memory.total_gb.toFixed(1)} GB
                    </Text>
                  </Group>
                  <Progress value={metrics.memory.percent} color={progressColor(metrics.memory.percent)} size="sm" radius="xl" />
                </div>
                {metrics.cpu.temp !== null && (
                  <StatRow label="CPU Temp" value={`${metrics.cpu.temp.toFixed(1)}°C`} />
                )}
                <StatRow
                  label="Load"
                  value={`${metrics.cpu.load_1m.toFixed(2)} / ${metrics.cpu.load_5m.toFixed(2)} / ${metrics.cpu.load_15m.toFixed(2)}`}
                />
                <StatRow
                  label="Network"
                  value={`↑${fmtBps(metrics.network.tx_bps)}`}
                  sub={`↓${fmtBps(metrics.network.rx_bps)}`}
                />
              </Stack>
            )}
          </SectionCard>

          {/* 2. Disk Usage */}
          <SectionCard icon={<IconDatabase size={18} />} iconColor="teal" title="Disk Usage">
            {diskLoading ? (
              <Skeleton height={120} radius="md" />
            ) : (
              <Stack gap={10}>
                {(disks ?? []).map((d) => (
                  <div key={d.mountpoint}>
                    <Group justify="space-between" mb={4}>
                      <Text size="xs" c="dimmed">{d.label}</Text>
                      <Text size="xs" fw={600}>{d.used_gb.toFixed(0)} / {d.total_gb.toFixed(0)} GB</Text>
                    </Group>
                    <Progress value={d.percent} color={progressColor(d.percent)} size="sm" radius="xl" />
                  </div>
                ))}
                {(disks ?? []).length === 0 && <Text size="sm" c="dimmed">No disks.</Text>}
              </Stack>
            )}
          </SectionCard>

          {/* 3. Firewall */}
          <SectionCard
            icon={<IconShield size={18} />}
            iconColor="red"
            title="Firewall"
            onExpand={firewall ? openIpModal : undefined}
          >
            {fwLoading ? (
              <Skeleton height={120} radius="md" />
            ) : firewall ? (
              <Stack gap={6}>
                <SimpleGrid cols={3} spacing="xs">
                  {[
                    { label: 'Blocks', value: firewall.total_blocks, color: 'red' },
                    { label: 'Unique IPs', value: firewall.unique_ips, color: 'orange' },
                    { label: 'Banned', value: firewall.banned_ips, color: 'grape' },
                  ].map((s) => (
                    <Stack key={s.label} gap={2} align="center" style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 4px' }}>
                      <Text size="xs" c="dimmed">{s.label}</Text>
                      <Badge color={s.color} variant="light">{s.value}</Badge>
                    </Stack>
                  ))}
                </SimpleGrid>
                {aiLatest?.report?.firewall_summary && (
                  <Group
                    gap="xs"
                    mt={4}
                    style={{ cursor: 'pointer', background: '#f8fafc', borderRadius: 8, padding: '6px 8px' }}
                    onClick={openAIModal}
                  >
                    <IconRobot size={14} color="gray" />
                    <Text size="xs" c="dimmed" lineClamp={2} style={{ flex: 1 }}>
                      {aiLatest.report.firewall_summary.message}
                    </Text>
                    <Badge
                      color={THREAT_COLORS[aiLatest.report.threat_level] ?? 'gray'}
                      variant="light"
                      size="xs"
                    >
                      {THREAT_LABELS[aiLatest.report.threat_level] ?? '—'}
                    </Badge>
                  </Group>
                )}
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">No data.</Text>
            )}
          </SectionCard>

          {/* 4. Nginx */}
          <SectionCard
            icon={<IconWorldWww size={18} />}
            iconColor="violet"
            title="Nginx (24h)"
            onExpand={nginx ? openNginxModal : undefined}
          >
            {nginxLoading ? (
              <Skeleton height={120} radius="md" />
            ) : nginx ? (
              <Stack gap={6}>
                <SimpleGrid cols={4} spacing="xs" style={{ cursor: 'pointer' }} onClick={openNginxModal}>
                  {[
                    { label: 'Req', value: nginx.total_requests, color: 'violet' },
                    { label: '2xx', value: nginx.status_2xx, color: 'green' },
                    { label: '4xx', value: nginx.status_4xx, color: 'orange' },
                    { label: '5xx', value: nginx.status_5xx, color: 'red' },
                  ].map((s) => (
                    <Stack key={s.label} gap={2} align="center" style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 4px' }}>
                      <Text size="xs" c="dimmed">{s.label}</Text>
                      <Badge color={s.color} variant="light">{s.value.toLocaleString()}</Badge>
                    </Stack>
                  ))}
                </SimpleGrid>
                {aiLatest?.report?.nginx_summary && (
                  <Group
                    gap="xs"
                    mt={4}
                    style={{ cursor: 'pointer', background: '#f8fafc', borderRadius: 8, padding: '6px 8px' }}
                    onClick={openAIModal}
                  >
                    <IconRobot size={14} color="gray" />
                    <Text size="xs" c="dimmed" lineClamp={2} style={{ flex: 1 }}>
                      {aiLatest.report.nginx_summary.message}
                    </Text>
                    <Badge
                      color={(aiLatest.report.nginx_summary.error_rate > 1
                        ? aiLatest.report.nginx_summary.error_rate
                        : aiLatest.report.nginx_summary.error_rate * 100) > 5 ? 'orange' : 'green'}
                      variant="light"
                      size="xs"
                    >
                      오류율 {(aiLatest.report.nginx_summary.error_rate > 1
                        ? aiLatest.report.nginx_summary.error_rate
                        : aiLatest.report.nginx_summary.error_rate * 100).toFixed(1)}%
                    </Badge>
                  </Group>
                )}
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">No data.</Text>
            )}
          </SectionCard>

          {/* 5. Network Interfaces */}
          <SectionCard icon={<IconNetwork size={18} />} iconColor="cyan" title="Network Interfaces">
            {ifaceLoading ? (
              <Skeleton height={120} radius="md" />
            ) : (
              <Table fz="xs" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Interface</Table.Th>
                    <Table.Th>Type</Table.Th>
                    <Table.Th>State</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {(ifaces ?? []).map((iface) => (
                    <Table.Tr key={iface.name}>
                      <Table.Td><Text size="xs" ff="monospace">{iface.name}</Text></Table.Td>
                      <Table.Td><Badge color="blue" variant="light" size="xs">{iface.type}</Badge></Table.Td>
                      <Table.Td><Badge color={iface.is_up ? 'green' : 'red'} variant="dot" size="xs">{iface.state}</Badge></Table.Td>
                    </Table.Tr>
                  ))}
                  {(ifaces ?? []).length === 0 && (
                    <Table.Tr>
                      <Table.Td colSpan={3}><Text c="dimmed" ta="center" size="xs">No interfaces.</Text></Table.Td>
                    </Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            )}
          </SectionCard>

          {/* 6. Kernel & Driver */}
          <SectionCard
            icon={<IconCpu2 size={18} />}
            iconColor="indigo"
            title="Kernel & Driver"
            onExpand={kernel ? openKernelModal : undefined}
          >
            {kernelLoading ? (
              <Skeleton height={120} radius="md" />
            ) : kernel ? (
              <Stack gap={8}>
                <Stack gap={2}>
                  <Text size="xs" c="dimmed">Current Kernel</Text>
                  <Text size="xs" fw={500} ff="monospace" c="dark.7" lineClamp={2}>
                    {kernel.current_kernel}
                  </Text>
                </Stack>
                <Group gap="xs">
                  <ThemeIcon size={20} radius="xl" color={kernel.r8125_loaded ? 'green' : 'red'} variant="light">
                    {kernel.r8125_loaded ? <IconCheck size={12} /> : <IconX size={12} />}
                  </ThemeIcon>
                  <Text size="sm" c="dark.7">
                    r8125 {kernel.r8125_loaded ? `v${kernel.r8125_driver_version}` : 'not loaded'}
                  </Text>
                </Group>
                {kernel.available_kernels.length > 0 && (
                  <Group gap="xs">
                    <IconAlertTriangle size={14} color="orange" />
                    <Text size="xs" c="orange">{kernel.available_kernels.length} update(s) available</Text>
                  </Group>
                )}
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">No data.</Text>
            )}
          </SectionCard>
        </SimpleGrid>
      </Stack>
    </>
  );
}
