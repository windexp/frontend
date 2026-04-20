'use client';

import { AppShell, Burger, Group, NavLink, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconCpu, IconBrandDocker, IconShieldLock, IconFileText, IconChartBar, IconRobot } from '@tabler/icons-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Dashboard', icon: IconCpu },
  { href: '/ai-usage', label: 'AI Usage', icon: IconRobot },
  { href: '/docker', label: 'VM & Docker', icon: IconBrandDocker },
  { href: '/security', label: 'Security', icon: IconShieldLock },
  { href: '/reports', label: 'AI Reports', icon: IconFileText },
  { href: '/logs', label: 'System Logs', icon: IconChartBar },
];

export function AppShellLayout({ children }: { children: React.ReactNode }) {
  const [opened, { toggle }] = useDisclosure();
  const pathname = usePathname();

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 220, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="lg"
      styles={{
        header: {
          background: 'white',
          borderBottom: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        },
        navbar: {
          background: '#f8fafc',
          borderRight: '1px solid #e2e8f0',
        },
        main: {
          background: '#f8fafc',
        },
      }}
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Text fw={800} size="lg" c="#1e293b" style={{ letterSpacing: '-0.3px' }}>
              NAS System Guard
            </Text>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        {navItems.map((item) => (
          <NavLink
            key={item.href}
            component={Link}
            href={item.href}
            label={item.label}
            leftSection={<item.icon size={16} />}
            active={pathname === item.href}
            mb={4}
            styles={{
              root: {
                borderRadius: 8,
                fontWeight: 500,
                color: '#475569',
                '&[dataActive]': {
                  background: '#eff6ff',
                  color: '#2563eb',
                },
              },
            }}
          />
        ))}
      </AppShell.Navbar>

      <AppShell.Main>{children}</AppShell.Main>
    </AppShell>
  );
}
