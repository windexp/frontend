'use client';

import {
  ActionIcon,
  Badge,
  Card,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import { IconRobot, IconRefresh } from '@tabler/icons-react';
import { useAiUsage, type AiUsageProvider } from '@/hooks/useAiUsage';

const cardStyle = {
  border: '1px solid #f1f5f9',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  background: 'white',
};

function remainingColor(remaining: number): string {
  if (remaining <= 20) return 'red';
  if (remaining <= 50) return 'yellow';
  return 'blue';
}

function ProviderCard({ provider }: { provider: AiUsageProvider }) {
  const disabled = !provider.enabled;
  const hasError = Boolean(provider.error);

  return (
    <Card radius="xl" p="xl" style={cardStyle}>
      <Group justify="space-between" mb="md" wrap="nowrap">
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={36} radius="md" color="blue" variant="light">
            <IconRobot size={18} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700} size="md" c="dark.8">{provider.provider}</Text>
            <Group gap={4}>
              {provider.plan && (
                <Badge color="gray" variant="light" size="xs">{provider.plan}</Badge>
              )}
              {provider.tier && provider.tier !== 'unknown' && (
                <Badge color="blue" variant="light" size="xs">{provider.tier}</Badge>
              )}
            </Group>
          </Stack>
        </Group>
        {disabled ? (
          <Badge color="gray" variant="light" size="sm">DISABLED</Badge>
        ) : hasError ? (
          <Badge color="red" variant="light" size="sm">ERROR</Badge>
        ) : (
          <Badge color="green" variant="light" size="sm">ACTIVE</Badge>
        )}
      </Group>

      {hasError ? (
        <Text size="sm" c="red.7" style={{ wordBreak: 'break-all' }}>{provider.error}</Text>
      ) : (
        <Stack gap={10}>
          {provider.limits.map((lim, idx) => {
            const remaining = Math.max(0, 100 - lim.used_pct);
            return (
              <div key={idx}>
                <Group justify="space-between" mb={4} wrap="nowrap">
                  <Text size="sm" c="dark.7" fw={500}>
                    {lim.type}
                    {lim.window && <Text span size="xs" c="dimmed" ml={6}>({lim.window})</Text>}
                  </Text>
                  <Text size="sm" c="dark.7" fw={700}>{remaining.toFixed(0)}% left</Text>
                </Group>
                <Progress value={remaining} color={remainingColor(remaining)} size="md" radius="md" />
                {lim.reset_at && (
                  <Text size="xs" c="dimmed" mt={4}>
                    Reset: {lim.reset_at}
                    {lim.reset_after_h != null && ` (${lim.reset_after_h}h left)`}
                  </Text>
                )}
              </div>
            );
          })}

          {provider.credits && provider.credits.has && (
            <Group
              gap={8}
              mt={4}
              style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 12px' }}
            >
              <Text size="sm" c="dark.7" fw={500}>Credits:</Text>
              <Text size="sm" c="dark.7">{provider.credits.balance || 'N/A'}</Text>
              {provider.credits.used_pct != null && (
                <Badge size="sm" color={remainingColor(100 - provider.credits.used_pct)} variant="light">
                  {(100 - provider.credits.used_pct).toFixed(0)}% left
                </Badge>
              )}
              {provider.credits.unlimited && (
                <Badge size="sm" color="teal" variant="light">unlimited</Badge>
              )}
            </Group>
          )}

          {provider.limits.length === 0 && !provider.credits?.has && (
            <Text size="sm" c="dimmed" ta="center" py="sm">No usage data.</Text>
          )}
        </Stack>
      )}
    </Card>
  );
}

export default function AiUsagePage() {
  const { data: aiUsage, loading, refreshing, refresh } = useAiUsage();

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <Text fw={800} size="xl" c="dark.8" style={{ letterSpacing: '-0.5px' }}>
          AI Usage
        </Text>
        <Group gap="sm">
          {aiUsage?.last_updated && (
            <Text size="xs" c="dimmed">
              Updated: {new Date(aiUsage.last_updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          )}
          <Tooltip label="즉시 갱신">
            <ActionIcon
              variant="light"
              color="blue"
              onClick={() => { void refresh(); }}
              loading={refreshing}
              aria-label="Refresh AI usage"
            >
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      {loading ? (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} height={180} radius="xl" />)}
        </SimpleGrid>
      ) : aiUsage && aiUsage.providers.length > 0 ? (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          {aiUsage.providers.map((p) => (
            <ProviderCard key={p.id} provider={p} />
          ))}
        </SimpleGrid>
      ) : (
        <Card radius="xl" p="xl" style={cardStyle}>
          <Stack align="center" py="xl" gap="xs">
            <ThemeIcon size={48} radius="xl" color="gray" variant="light">
              <IconRobot size={24} />
            </ThemeIcon>
            <Text size="sm" c="dimmed">No AI usage data available.</Text>
            <Text size="xs" c="dimmed" ta="center">Check credential mounts and ZAI_API_KEY.</Text>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
