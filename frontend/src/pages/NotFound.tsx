
import { Box, Heading, Text, Button, Center, VStack } from '@chakra-ui/react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <Center minH="100vh" bg="gray.50">
      <VStack spacing={6} textAlign="center">
        <Heading as="h1" size="4xl" color="brand.600">
          404
        </Heading>
        <Heading as="h2" size="lg" fontWeight="medium">
          Page Not Found
        </Heading>
        <Text fontSize="lg" color="gray.600">
          Sorry, the page you're looking for doesn't exist.
        </Text>
        <Button as={Link} to="/" colorScheme="brand">
          Go to Home
        </Button>
      </VStack>
    </Center>
  );
};

export default NotFound;