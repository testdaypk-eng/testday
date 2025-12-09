
import { Box, Drawer, DrawerContent, useDisclosure, Flex } from '@chakra-ui/react';
import { Outlet } from 'react-router-dom';
import SidebarContent from './Sidebar';
import Header from './Header';

export default function AdminLayout() {
  const { isOpen, onOpen, onClose } = useDisclosure();
  return (
    <Box minH="100vh" bg="gray.100">
      {/* --- Sidebar (for desktop) --- */}
      <SidebarContent
        onClose={onClose}
        display={{ base: 'none', md: 'block' }}
      />
      
      {/* --- Mobile Nav --- */}
      <Drawer
        isOpen={isOpen}
        placement="left"
        onClose={onClose}
        returnFocusOnClose={false}
        onOverlayClick={onClose}
        size="full"
      >
        <DrawerContent>
          <SidebarContent onClose={onClose} />
        </DrawerContent>
      </Drawer>

      {/* --- Main Content Area --- */}
      <Box ml={{ base: 0, md: 60 }} transition=".3s ease">
        {/* --- Top Header Bar --- */}
        <Header onOpen={onOpen} />

        {/* --- Page Content --- */}
        <Box as="main" p={8}>
          {/* This Outlet renders the nested page (e.g., Dashboard) */}
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}