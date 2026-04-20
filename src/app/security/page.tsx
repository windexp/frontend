'use client';

import { useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  Group,
  Progress,
  Select,
  Skeleton,
  Stack,
  Text,
  Timeline,
  Title,
  Divider,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconCertificate,
  IconLock,
  IconShield,
  IconShieldOff,
} from '@tabler/icons-react';
import { useFetch } from '@/hooks/useFetch';

interface SecurityEventResponse {
  id: number;
  timestamp: string;
  event_type: string;
  source_ip: string | null;
  details: string;
}

interface CertInfo {
  domain: string;
  expires_at: string;
  days_remaining: number;
  issuer: string | null;
  is_valid: boolean;
}

const EVENT_TYPE_OPTIONS = [
  { value: '', label: 'All Events' },
  { value: 'NGINX_ERROR', label: 'Nginx Error' },
  { value: 'UFW_BLOCK', label: 'UFW Block' },
  { value: 'FAIL2BAN_BAN', label: 'Fail2ban Ban' },
];

function eventColor(type: string): string {
  const t = type.toUpperCase();
  if (t === 'FAIL2BAN_BAN') return 'red';
  if (t === 'UFW_BLOCK') return 'orange';
  if (t === 'NGINX_ERROR') return 'blue';
  return 'gray';
}

function eventIcon(type: string) {
  const t = type.toUpperCase();
  if (t === 'FAIL2BAN_BAN') return <IconShieldOff size={14} />;
  if (t === 'UFW_BLOCK') return <IconLock size={14} />;
  return <IconShield size={14} />;
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString();
}

function certBadgeColor(days: number): string {
  if (days > 30) return 'green';
  if (days > 7) return 'yellow';
  return 'red';
}

function CertCard({ cert }: { cert: CertInfo }) {
  const color = certBadgeColor(cert.days_remaining);
  const progress = Math.max(0, Math.min(100, (cert.days_remaining / 90) * 100));

  return (
    <Card withBorder radius="md" p="md" className="card-hover">
      <Group justify="space-between" mb={8}>
        <Group gap={6}>
          <IconCertificate size={16} color="var(--mantine-color-blue-6)" />
          <Text fw={600} size="sm">{cert.domain}</Text>
        </Group>
        <Badge color={color} size="sm" variant="light">
          {cert.is_valid ? `${cert.days_remaining}d` : 'EXPIRED'}
        </Badge>
      </Group>

      <Progress value={progress} color={color} size="sm" mb={8} />

      <Stack gap={4}>
        <Group justify="space-between">
          <Text size="xs" c="dimmed">Expires</Text>
          <Text size="xs" fw={500}>{fmtDateTime(cert.expires_at)}</Text>
        </Group>
        {cert.issuer && (
          <Group justify="space-between">
            <Text size="xs" c="dimmed">Issuer</Text>
            <Text size="xs" truncate style={{ maxWidth: 180 }}>{cert.issuer}</Text>
          </Group>
        )}
      </Stack>
    </Card>
  );
}

export default function SecurityPage() {
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('');

  const eventsPath = eventTypeFilter
    ? `/api/v1/security/events?limit=100&event_type=${eventTypeFilter}`
    : '/api/v1/security/events?limit=100';

  const { data: events, loading: eLoading, error: eError } = useFetch<SecurityEventResponse[]>(eventsPath);
  const { data: certs, loading: cLoading, error: cError } = useFetch<CertInfo[]>('/api/v1/security/certs');

  return (
    <Stack gap="xl">
      <Stack gap="xs">
        <Title order={2} fw={800}>Security & SSL</Title>
        <Text size="sm" c="dimmed">SSL certificates and security event monitoring</Text>
      </Stack>

      <section>
        <Group justify="space-between" mb="md">
          <Title order={4} fw={700}>SSL Certificates</Title>
        </Group>

        {cError && (
          <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
            Failed to load certificates: {cError}
          </Alert>
        )}

        {cLoading ? (
          <Group gap="md">
            {[1, 2, 3].map((i) => <Skeleton key={i} height={120} width={280} radius="md" />)}
          </Group>
        ) : (
          <Group gap="md" align="flex-start" wrap="wrap">
            {(certs ?? []).map((cert) => (
              <div key={cert.domain} style={{ width: 320, flexShrink: 0 }}>
                <CertCard cert={cert} />
              </div>
            ))}
            {(certs ?? []).length === 0 && (
              <Text c="dimmed" fs="italic">No SSL certificates found in /etc/letsencrypt/live</Text>
            )}
          </Group>
        )}
      </section>

      <Divider variant="dashed" />

      <section>
        <Group justify="space-between" align="center" mb="md">
          <Title order={4} fw={700}>Security Event Timeline</Title>
          <Select
            size="xs"
            data={EVENT_TYPE_OPTIONS}
            value={eventTypeFilter}
            onChange={(v) => setEventTypeFilter(v ?? '')}
            placeholder="Filter events"
            clearable
            radius="md"
            style={{ width: 180 }}
          />
        </Group>

        {eError && (
          <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
            Failed to load events: {eError}
          </Alert>
        )}

        {eLoading ? (
          <Stack gap="sm">
            {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} height={64} radius="md" />)}
          </Stack>
        ) : (events ?? []).length === 0 ? (
          <Text c="dimmed" fs="italic">No security events found.</Text>
        ) : (
          <Timeline active={-1} bulletSize={28} lineWidth={2} mt="lg">
            {(events ?? []).map((ev) => (
              <Timeline.Item
                key={ev.id}
                bullet={eventIcon(ev.event_type)}
                color={eventColor(ev.event_type)}
                title={
                  <Group gap={8}>
                    <Badge color={eventColor(ev.event_type)} size="xs" variant="light" radius="sm">
                      {ev.event_type}
                    </Badge>
                    {ev.source_ip && (
                      <Text size="xs" c="dimmed" fw={500}>{ev.source_ip}</Text>
                    )}
                  </Group>
                }
              >
                <Text size="xs" c="dimmed" mb={2} fw={500}>{fmtDateTime(ev.timestamp)}</Text>
                <Text size="sm" c="dark.7" fw={400}>{ev.details}</Text>
              </Timeline.Item>
            ))}
          </Timeline>
        )}
      </section>
    </Stack>
  );
}
