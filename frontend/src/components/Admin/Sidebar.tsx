import {
  Box,
  CloseButton,
  Flex,
  Heading,
  Icon,
  Link,
  BoxProps,
  useColorModeValue,
} from '@chakra-ui/react';
import { IconType } from 'react-icons';
import {
  FiFileText,
  FiBookOpen,
  FiCheckSquare,
  FiLayers,
  FiArrowLeft, // New icon
} from 'react-icons/fi';
import { NavLink as RouterLink, useLocation } from 'react-router-dom';

interface LinkItemProps {
  name: string;
  icon: IconType;
  path: string;
}
const LinkItems: Array<LinkItemProps> = [
  // Removed "Dashboard" as it is now public
  { name: 'Question Bank', icon: FiFileText, path: '/admin/questions' },
  { name: 'Manage Classes', icon: FiLayers, path: '/admin/manage-classes' },
  { name: 'Manage Subjects', icon: FiBookOpen, path: '/admin/manage-subjects' },
  { name: 'Grading', icon: FiCheckSquare, path: '/admin/grading' },
  { name: 'Back to Home', icon: FiArrowLeft, path: '/' }, // Added Link to Home
];

interface SidebarProps extends BoxProps {
  onClose: () => void;
}

const SidebarContent = ({ onClose, ...rest }: SidebarProps) => {
  return (
    <Box
      transition="3s ease"
      bg={useColorModeValue('white', 'gray.900')}
      borderRight="1px"
      borderRightColor={useColorModeValue('gray.200', 'gray.800')}
      w={{ base: 'full', md: 60 }}
      pos="fixed"
      h="full"
      {...rest}
    >
      <Flex h="20" alignItems="center" mx="8" justifyContent="space-between">
        <Heading as="h2" size="lg" color="brand.600" fontWeight="700">
          TestDay
        </Heading>
        <CloseButton display={{ base: 'flex', md: 'none' }} onClick={onClose} />
      </Flex>
      
      {LinkItems.map((link) => (
        <NavItem key={link.name} icon={link.icon} path={link.path} onClick={onClose}>
          {link.name}
        </NavItem>
      ))}
    </Box>
  );
};

interface NavItemProps extends BoxProps {
  icon: IconType;
  path: string;
  children: React.ReactNode;
}
const NavItem = ({ icon, path, children, ...rest }: NavItemProps) => {
  const location = useLocation();
  const isActive = location.pathname.startsWith(path) && path !== '/';

  return (
    <Link
      as={RouterLink}
      to={path}
      style={{ textDecoration: 'none' }}
      _focus={{ boxShadow: 'none' }}
    >
      <Flex
        align="center"
        p="4"
        mx="4"
        my="1" 
        borderRadius="md" 
        cursor="pointer"
        color={isActive ? 'white' : 'neutral.900'}
        bg={isActive ? 'brand.600' : 'transparent'}
        fontWeight={isActive ? '600' : '500'}
        _hover={{
          bg: isActive ? 'brand.700' : 'brand.50',
          color: isActive ? 'white' : 'brand.600',
        }}
        {...rest}
      >
        {icon && (
          <Icon
            mr="4"
            fontSize="18"
            as={icon}
          />
        )}
        {children}
      </Flex>
    </Link>
  );
};

export default SidebarContent;