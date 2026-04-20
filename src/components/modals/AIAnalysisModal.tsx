'use client';

import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Loader,
  Modal,
  RingProgress,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { IconRobot, IconShield, IconWorldWww, IconSearch } from '@tabler/icons-react';

interface NotableIP {
  ip: string;
  threat_type: string;
  risk: string;
  reason: string;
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
  notable_ips: NotableIP[];
  detailed_analysis: string;
  analysis_time: string;
  model_used: string;
  trend: string | null;
  trend_details: string | null;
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

interface Props {
  opened: boolean;
  onClose: () => void;
  report: AIAnalysisReport | null;
  reports: AIAnalysisReport[];
  status: AIStatusResponse | null;
  onAnalyze: () => void;
  analyzing: boolean;
}

const THREAT_COLORS: Record<string, string> = {
  NONE: 'gray', LOW: 'green', MEDIUM: 'yellow', HIGH: 'orange', CRITICAL: 'red',
};
const THREAT_LABELS: Record<string, string> = {
  NONE: '안전', LOW: '낮음', MEDIUM: '주의', HIGH: '경고', CRITICAL: '위험',
};
const RISK_COLORS: Record<string, string> = {
  low: 'green', medium: 'yellow', high: 'red',
};
const TREND_LABELS: Record<string, string> = {
  improving: '↑ 개선', stable: '→ 안정', worsening: '↗ 악화',
};
const TREND_COLORS: Record<string, string> = {
  improving: 'green', stable: 'gray', worsening: 'orange',
};
const STATUS_COLORS: Record<string, string> = {
  normal: 'green', warning: 'yellow', danger: 'red',
};

function formatTabLabel(analysisTime: string, index: number): string {
  if (index === 0) return '최신';
  return `${index}일 전`;
}

export function ReportView({ report, status }: { report: AIAnalysisReport; status: AIStatusResponse | null }) {
  const threatColor = THREAT_COLORS[report.threat_level] ?? 'gray';
  const threatLabel = THREAT_LABELS[report.threat_level] ?? report.threat_level;

  return (
    <Stack gap="md">
      <Group align="flex-start" gap="md">
        <RingProgress
          size={110}
          thickness={10}
          sections={[{ value: report.threat_score, color: threatColor }]}
          label={
            <Stack gap={2} align="center">
              <Text size="lg" fw={900} c={threatColor} style={{ lineHeight: 1 }}>
                {report.threat_score}
              </Text>
              <Text size="xs" c="dimmed">점</Text>
            </Stack>
          }
        />
        <Stack gap={6} style={{ flex: 1 }}>
          <Group gap="xs" align="center">
            <Badge color={threatColor} variant="filled" size="md">{threatLabel}</Badge>
            {report.trend && (
              <Badge color={TREND_COLORS[report.trend] ?? 'gray'} variant="light" size="sm">
                {TREND_LABELS[report.trend] ?? report.trend}
              </Badge>
            )}
            <Text size="xs" c="dimmed" style={{ marginLeft: 'auto' }}>{report.model_used}</Text>
          </Group>
          <Text size="sm" c="dark.7">{report.summary}</Text>
          {report.trend_details && (
            <Text size="xs" c="dimmed">
              {report.trend && TREND_LABELS[report.trend]} {report.trend_details}
            </Text>
          )}
          <Text size="xs" c="dimmed">
            {new Date(report.analysis_time).toLocaleString('ko-KR')}
          </Text>
        </Stack>
      </Group>

      <SimpleGrid cols={2} spacing="sm">
        <Card radius="md" p="sm" style={{ background: '#f8fafc', border: '1px solid #f1f5f9' }}>
          <Group gap="xs" mb={6}>
            <ThemeIcon size={22} radius="md" color="red" variant="light">
              <IconShield size={12} />
            </ThemeIcon>
            <Text size="sm" fw={600} c="dark">방화벽</Text>
            <Badge color={STATUS_COLORS[report.firewall_summary.status] ?? 'gray'} variant="dot" size="xs" style={{ marginLeft: 'auto' }}>
              {report.firewall_summary.status === 'normal' ? '정상' : report.firewall_summary.status === 'warning' ? '경고' : '위험'}
            </Badge>
          </Group>
          <Text size="xs" c="dimmed" mb={4}>
            차단: {report.firewall_summary.blocked_count.toLocaleString()} · 위협: {report.firewall_summary.real_threats}
          </Text>
          <Text size="xs" c="dark.6" lineClamp={3}>{report.firewall_summary.message}</Text>
        </Card>
        <Card radius="md" p="sm" style={{ background: '#f8fafc', border: '1px solid #f1f5f9' }}>
          <Group gap="xs" mb={6}>
            <ThemeIcon size={22} radius="md" color="violet" variant="light">
              <IconWorldWww size={12} />
            </ThemeIcon>
            <Text size="sm" fw={600} c="dark">Nginx</Text>
            <Badge color={STATUS_COLORS[report.nginx_summary.status] ?? 'gray'} variant="dot" size="xs" style={{ marginLeft: 'auto' }}>
              {report.nginx_summary.status === 'normal' ? '정상' : report.nginx_summary.status === 'warning' ? '경고' : '위험'}
            </Badge>
          </Group>
          <Text size="xs" c="dimmed" mb={4}>
            요청: {report.nginx_summary.total_requests.toLocaleString()} · 오류율: {(report.nginx_summary.error_rate > 1
              ? report.nginx_summary.error_rate
              : report.nginx_summary.error_rate * 100).toFixed(1)}%
          </Text>
          <Text size="xs" c="dark.6" lineClamp={3}>{report.nginx_summary.message}</Text>
        </Card>
      </SimpleGrid>

      {report.key_findings.length > 0 && (
        <Stack gap={4}>
          <Group gap="xs">
            <IconSearch size={14} color="gray" />
            <Text size="sm" fw={600} c="dark">주요 발견사항</Text>
          </Group>
          {report.key_findings.map((finding, i) => (
            <Text key={i} size="xs" c="dark.6">• {finding}</Text>
          ))}
        </Stack>
      )}

      {report.notable_ips.length > 0 && (
        <Stack gap={6}>
          <Text size="sm" fw={600} c="dark">주목할 IP</Text>
          <Table highlightOnHover fz="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>IP</Table.Th>
                <Table.Th>위협 유형</Table.Th>
                <Table.Th>위험도</Table.Th>
                <Table.Th>사유</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {report.notable_ips.map((ip) => (
                <Table.Tr key={ip.ip}>
                  <Table.Td><Text size="xs" ff="monospace">{ip.ip}</Text></Table.Td>
                  <Table.Td><Badge size="xs" variant="light">{ip.threat_type}</Badge></Table.Td>
                  <Table.Td>
                    <Badge size="xs" color={RISK_COLORS[ip.risk] ?? 'gray'} variant="light">{ip.risk}</Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" c="dimmed" truncate style={{ maxWidth: 200 }}>{ip.reason}</Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Stack>
      )}

      {report.recommendations.length > 0 && (
        <Stack gap={4}>
          <Text size="sm" fw={600} c="dark">권장 조치</Text>
          {report.recommendations.map((rec, i) => (
            <Text key={i} size="xs" c="dark.6">→ {rec}</Text>
          ))}
        </Stack>
      )}

      {report.detailed_analysis && (
        <Stack gap={4}>
          <Text size="sm" fw={600} c="dark">상세 분석</Text>
          <Text size="xs" c="dark.6" style={{ whiteSpace: 'pre-wrap' }}>{report.detailed_analysis}</Text>
        </Stack>
      )}

      <Divider />

      <Group justify="flex-end" align="center">
        <Stack gap={2}>
          {status && (
            <Text size="xs" c="dimmed">
              저장된 리포트: {status.reports_count}개
            </Text>
          )}
          {status?.last_error && (
            <Text size="xs" c="red">마지막 오류: {status.last_error}</Text>
          )}
        </Stack>
      </Group>
    </Stack>
  );
}

export function AIAnalysisModal({ opened, onClose, report, reports, status, onAnalyze, analyzing }: Props) {
  const latestThreatLevel = report?.threat_level ?? 'NONE';
  const threatColor = THREAT_COLORS[latestThreatLevel] ?? 'gray';
  const threatLabel = THREAT_LABELS[latestThreatLevel] ?? '—';

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="sm">
          <ThemeIcon size={28} radius="md" color="violet" variant="light">
            <IconRobot size={16} />
          </ThemeIcon>
          <Stack gap={0}>
            <Text fw={700} size="sm" c="dark">AI Security Analysis</Text>
            <Text size="xs" c="dimmed">Powered by Gemini</Text>
          </Stack>
        </Group>
      }
      size="xl"
      radius="lg"
    >
      <Group justify="space-between" mb="md">
        <Group gap="xs">
          <Badge color={threatColor} variant="dot" size="md">{threatLabel}</Badge>
          {report && (
            <Text size="sm" c="dimmed">위협 {report.threat_score}점 분석</Text>
          )}
        </Group>
        <Button
          leftSection={analyzing ? <Loader size="xs" /> : undefined}
          loading={analyzing}
          onClick={onAnalyze}
          disabled={analyzing || (status?.is_running ?? false)}
          color="blue"
          variant="light"
          size="xs"
        >
          🔄 AI 분석하기
        </Button>
      </Group>

      {reports.length > 0 ? (
        <Tabs defaultValue="0" variant="pills" radius="md">
          <Tabs.List mb="md">
            {reports.map((r, i) => (
              <Tabs.Tab key={i} value={String(i)} fz="xs">
                {formatTabLabel(r.analysis_time, i)}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {reports.map((r, i) => (
            <Tabs.Panel key={i} value={String(i)}>
              <ScrollArea h={480} type="auto">
                <ReportView report={r} status={i === 0 ? status : null} />
              </ScrollArea>
            </Tabs.Panel>
          ))}
        </Tabs>
      ) : (
        <Stack align="center" gap="md" py="xl">
          <Text c="dimmed" size="sm">아직 AI 분석 결과가 없습니다</Text>
          {status?.last_error && (
            <Text size="xs" c="red">오류: {status.last_error}</Text>
          )}
        </Stack>
      )}
    </Modal>
  );
}
