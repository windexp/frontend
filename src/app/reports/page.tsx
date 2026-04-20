'use client';

import { useCallback, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Modal,
  Paper,
  ScrollArea,
  Skeleton,
  Stack,
  Tabs,
  Text,
  Textarea,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconAlertCircle,
  IconFileText,
  IconRefresh,
  IconRobot,
  IconSend,
} from '@tabler/icons-react';
import ReactMarkdown from 'react-markdown';
import { useFetch } from '@/hooks/useFetch';
import { ReportView } from '@/components/modals/AIAnalysisModal';

interface ReportListItem {
  filename: string;
  created_at: string;
  size_bytes: number;
}

interface ReportContent {
  filename: string;
  content: string;
  created_at: string;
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

interface AIReportsResponse {
  reports: AIAnalysisReport[];
  total: number;
}

const API_BASE = '';

const THREAT_COLORS: Record<string, string> = {
  NONE: 'gray', LOW: 'green', MEDIUM: 'yellow', HIGH: 'orange', CRITICAL: 'red',
};
const THREAT_LABELS: Record<string, string> = {
  NONE: '안전', LOW: '낮음', MEDIUM: '주의', HIGH: '경고', CRITICAL: '위험',
};

function fmtSize(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${(bytes / 1_024).toFixed(1)} KB`;
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString();
}

export default function ReportsPage() {
  const {
    data: mdReports,
    loading: mdLoading,
    error: mdError,
    refetch: mdRefetch,
  } = useFetch<ReportListItem[]>('/api/v1/reports');

  const {
    data: aiData,
    loading: aiLoading,
    error: aiError,
    refetch: aiRefetch,
  } = useFetch<AIReportsResponse>('/api/v1/ai/reports');

  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [reportContent, setReportContent] = useState<ReportContent | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);

  const [selectedAI, setSelectedAI] = useState<AIAnalysisReport | null>(null);

  const [generating, setGenerating] = useState(false);
  const [generateMsg, setGenerateMsg] = useState<string | null>(null);
  const [modalOpened, { open: openRequestModal, close: closeRequestModal }] = useDisclosure(false);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [sendMsg, setSendMsg] = useState<string | null>(null);

  const aiReports = aiData?.reports ?? [];

  const handleRefreshAll = useCallback(() => {
    mdRefetch();
    aiRefetch();
  }, [mdRefetch, aiRefetch]);

  const loadMdReport = useCallback(async (filename: string) => {
    setSelectedFile(filename);
    setSelectedAI(null);
    setContentLoading(true);
    setContentError(null);
    setReportContent(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/reports/${encodeURIComponent(filename)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json() as ReportContent;
      setReportContent(data);
    } catch (err) {
      setContentError(err instanceof Error ? err.message : String(err));
    } finally {
      setContentLoading(false);
    }
  }, []);

  const handleSelectAI = useCallback((report: AIAnalysisReport) => {
    setSelectedAI(report);
    setSelectedFile(null);
    setReportContent(null);
    setContentError(null);
  }, []);

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    setGenerateMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/reports/generate`, { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      setGenerateMsg('Report generation queued. Refresh the list in a moment.');
      mdRefetch();
    } catch (err) {
      setGenerateMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setGenerating(false);
    }
  }, [mdRefetch]);

  const handleRequestAnalysis = useCallback(async () => {
    setSending(true);
    setSendMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/ai/request-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      setSendMsg('분석 요청이 SysGuard에 전달되었습니다.');
      setComment('');
      closeRequestModal();
    } catch (err) {
      setSendMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSending(false);
    }
  }, [comment, closeRequestModal]);

  return (
    <Stack gap="md">
      <Modal
        opened={modalOpened}
        onClose={closeRequestModal}
        title="상세 분석 요청"
        size="md"
        radius="md"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            SysGuard 에이전트에게 상세 보안 분석을 요청합니다. 분석 요청 내용을 입력하세요.
          </Text>
          <Textarea
            placeholder="분석 요청 내용을 입력하세요... (예: 최근 nginx 오류 패턴 집중 분석)"
            minRows={4}
            value={comment}
            onChange={(e) => setComment(e.currentTarget.value)}
          />
          {sendMsg && (
            <Alert
              icon={<IconAlertCircle size={16} />}
              color={sendMsg.startsWith('Error') ? 'red' : 'green'}
            >
              {sendMsg}
            </Alert>
          )}
          <Group justify="flex-end" gap="xs">
            <Button variant="subtle" color="gray" onClick={closeRequestModal}>취소</Button>
            <Button
              color="violet"
              loading={sending}
              disabled={!comment.trim()}
              leftSection={<IconSend size={14} />}
              onClick={handleRequestAnalysis}
            >
              요청 전송
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Group justify="space-between" align="center">
        <Title order={2}>AI Reports</Title>
        <Group gap="xs">
          <Button
            size="sm"
            variant="light"
            leftSection={<IconRefresh size={14} />}
            onClick={handleRefreshAll}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            leftSection={<IconFileText size={14} />}
            loading={generating}
            onClick={handleGenerate}
          >
            Generate Report
          </Button>
          <Button
            size="sm"
            variant="filled"
            color="violet"
            leftSection={<IconSend size={14} />}
            onClick={openRequestModal}
          >
            상세 분석 요청
          </Button>
        </Group>
      </Group>

      {generateMsg && (
        <Alert
          icon={<IconAlertCircle size={16} />}
          color={generateMsg.startsWith('Error') ? 'red' : 'green'}
          withCloseButton
          onClose={() => setGenerateMsg(null)}
        >
          {generateMsg}
        </Alert>
      )}

      <Group gap="md" align="flex-start" style={{ minHeight: 500 }}>
        <Stack gap={4} style={{ width: 280, flexShrink: 0 }}>
          <Tabs defaultValue="ai" variant="pills" radius="sm">
            <Tabs.List mb="xs">
              <Tabs.Tab value="ai" leftSection={<IconRobot size={13} />} fz="xs">
                AI 분석
                {aiReports.length > 0 && (
                  <Badge size="xs" variant="filled" color="violet" ml={4}>
                    {aiReports.length}
                  </Badge>
                )}
              </Tabs.Tab>
              <Tabs.Tab value="archive" leftSection={<IconFileText size={13} />} fz="xs">
                아카이브
                {(mdReports ?? []).length > 0 && (
                  <Badge size="xs" variant="light" color="gray" ml={4}>
                    {(mdReports ?? []).length}
                  </Badge>
                )}
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="ai">
              {aiError && (
                <Alert icon={<IconAlertCircle size={16} />} color="red" mb="xs">
                  {aiError}
                </Alert>
              )}
              {aiLoading ? (
                <Stack gap="xs">
                  {[1, 2, 3].map((i) => <Skeleton key={i} height={56} radius="md" />)}
                </Stack>
              ) : aiReports.length === 0 ? (
                <Text c="dimmed" size="sm">AI 분석 결과가 없습니다.</Text>
              ) : (
                <ScrollArea h={480}>
                  <Stack gap={4}>
                    {aiReports.map((r, idx) => {
                      const color = THREAT_COLORS[r.threat_level] ?? 'gray';
                      const label = THREAT_LABELS[r.threat_level] ?? r.threat_level;
                      const isSelected = selectedAI === r;
                      return (
                        <Card
                          key={idx}
                          withBorder
                          radius="sm"
                          p="xs"
                          style={{
                            cursor: 'pointer',
                            borderColor: isSelected ? 'var(--mantine-color-violet-5)' : undefined,
                          }}
                          onClick={() => handleSelectAI(r)}
                        >
                          <Group justify="space-between" gap={4}>
                            <Text size="xs" fw={600} truncate style={{ maxWidth: 140 }}>
                              {idx === 0 ? '최신 분석' : `분석 #${idx + 1}`}
                            </Text>
                            <Badge size="xs" variant="light" color={color}>
                              {label}
                            </Badge>
                          </Group>
                          <Group gap={4}>
                            <Text size="xs" c="dimmed">{fmtDateTime(r.analysis_time)}</Text>
                            <Text size="xs" c="dimmed">·</Text>
                            <Text size="xs" c="dimmed">{r.threat_score}점</Text>
                          </Group>
                        </Card>
                      );
                    })}
                  </Stack>
                </ScrollArea>
              )}
            </Tabs.Panel>

            <Tabs.Panel value="archive">
              {mdError && (
                <Alert icon={<IconAlertCircle size={16} />} color="red" mb="xs">
                  {mdError}
                </Alert>
              )}
              {mdLoading ? (
                <Stack gap="xs">
                  {[1, 2, 3].map((i) => <Skeleton key={i} height={56} radius="md" />)}
                </Stack>
              ) : (mdReports ?? []).length === 0 ? (
                <Text c="dimmed" size="sm">No reports found.</Text>
              ) : (
                <ScrollArea h={480}>
                  <Stack gap={4}>
                    {(mdReports ?? []).map((r) => (
                      <Card
                        key={r.filename}
                        withBorder
                        radius="sm"
                        p="xs"
                        style={{
                          cursor: 'pointer',
                          borderColor: selectedFile === r.filename
                            ? 'var(--mantine-color-blue-5)'
                            : undefined,
                        }}
                        onClick={() => loadMdReport(r.filename)}
                      >
                        <Group justify="space-between" gap={4}>
                          <Text size="xs" fw={600} truncate style={{ maxWidth: 160 }}>
                            {r.filename}
                          </Text>
                          <Badge size="xs" variant="light" color="gray">
                            {fmtSize(r.size_bytes)}
                          </Badge>
                        </Group>
                        <Text size="xs" c="dimmed">{fmtDateTime(r.created_at)}</Text>
                      </Card>
                    ))}
                  </Stack>
                </ScrollArea>
              )}
            </Tabs.Panel>
          </Tabs>
        </Stack>

        <Divider orientation="vertical" />

        <Stack gap="sm" style={{ flex: 1, minWidth: 0 }}>
          {selectedAI && (
            <Paper withBorder p="md" radius="md">
              <ScrollArea h={500} type="auto">
                <ReportView report={selectedAI} status={null} />
              </ScrollArea>
            </Paper>
          )}

          {!selectedAI && (
            <>
              {!selectedFile && (
                <Text c="dimmed" size="sm">Select a report from the list to view its contents.</Text>
              )}
              {contentError && (
                <Alert icon={<IconAlertCircle size={16} />} color="red">
                  {contentError}
                </Alert>
              )}
              {contentLoading && (
                <Stack gap="xs">
                  {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} height={16} radius="sm" />)}
                </Stack>
              )}
              {reportContent && !contentLoading && (
                <>
                  <Group justify="space-between">
                    <Text size="sm" fw={600}>{reportContent.filename}</Text>
                    <Text size="xs" c="dimmed">{fmtDateTime(reportContent.created_at)}</Text>
                  </Group>
                  <Paper withBorder p="md" radius="md">
                    <ScrollArea h={480}>
                      <div className="markdown-body">
                        <ReactMarkdown>{reportContent.content}</ReactMarkdown>
                      </div>
                    </ScrollArea>
                  </Paper>
                </>
              )}
            </>
          )}
        </Stack>
      </Group>
    </Stack>
  );
}
