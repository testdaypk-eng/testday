import React, { useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import {
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Input,
  VStack,
  Heading,
  Container,
  Alert,
  AlertIcon,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Text,
  Icon,
  IconButton,
  Flex,
  Image,
  Link,
  Checkbox,
  HStack
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import api from '../services/api';
import { FiMail, FiLock, FiEye, FiEyeOff, FiArrowLeft } from 'react-icons/fi';

type LoginFormInputs = {
  username: string;
  password: string;
};

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    handleSubmit,
    register,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInputs>();

  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    setError(null);
    try {
      const formData = new URLSearchParams();
      formData.append('username', data.username);
      formData.append('password', data.password);
      const response = await api.post('/auth/token', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      await login(response.data.access_token);
    } catch (err: any) {
      if (err.response && err.response.data.detail) {
        setError(err.response.data.detail);
      } else {
        setError('Login failed. Please try again.');
      }
    }
  };

  return (
    <Flex minH="100vh">
      
      {/* --- LEFT SIDE: IMAGE & BRANDING (Hidden on Mobile) --- */}
      <Box 
        flex="1" 
        display={{ base: 'none', md: 'flex' }} 
        bg="brand.900" 
        position="relative" 
        alignItems="center" 
        justifyContent="center"
        overflow="hidden"
      >
        {/* Background Image with Overlay */}
        <Image 
            src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?ixlib=rb-1.2.1&auto=format&fit=crop&w=1950&q=80" 
            alt="Library"
            objectFit="cover"
            w="100%"
            h="100%"
            position="absolute"
            top="0"
            left="0"
            opacity={0.4}
        />
        
        {/* Content over Image */}
        <VStack position="relative" zIndex={1} color="white" spacing={6} px={12} textAlign="center">
            <Heading size="2xl" fontWeight="900" letterSpacing="tight">Testday</Heading>
            <Text fontSize="xl" fontWeight="300" maxW="lg">
                The most advanced platform for automated exam generation and student assessment.
            </Text>
            <Box h="2px" w="100px" bg="whiteAlpha.600" mt={4} />
        </VStack>
      </Box>

      {/* --- RIGHT SIDE: FORM --- */}
      <Flex flex="1" align="center" justify="center" bg="white" px={8}>
        <Container maxW="md">
            
            {/* Back Link */}
            <Button 
                variant="link" 
                leftIcon={<FiArrowLeft />} 
                mb={8} 
                onClick={() => navigate('/')}
                color="gray.500"
                _hover={{ textDecoration: 'none', color: 'brand.600' }}
            >
                Back to Home
            </Button>

            <VStack spacing={8} align="stretch" as="form" onSubmit={handleSubmit(onSubmit)}>
                
                <Box>
                    <Heading fontSize="3xl" fontWeight="bold" color="gray.800">Welcome Back</Heading>
                    <Text color="gray.500" mt={2}>Please enter your details to sign in.</Text>
                </Box>

                {error && (
                    <Alert status="error" borderRadius="md" variant="left-accent">
                        <AlertIcon /> {error}
                    </Alert>
                )}

                <VStack spacing={5}>
                    <FormControl isInvalid={!!errors.username}>
                        <FormLabel color="gray.700" fontWeight="600">Email Address</FormLabel>
                        <InputGroup size="lg">
                            <InputLeftElement pointerEvents="none" children={<Icon as={FiMail} color="gray.400" />} />
                            <Input
                                id="username"
                                type="email"
                                placeholder="Enter your email"
                                _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 1px var(--chakra-colors-brand-500)' }}
                                {...register('username', { required: 'Email is required' })}
                            />
                        </InputGroup>
                        <FormErrorMessage>{errors.username && errors.username.message}</FormErrorMessage>
                    </FormControl>

                    <FormControl isInvalid={!!errors.password}>
                        <FormLabel color="gray.700" fontWeight="600">Password</FormLabel>
                        <InputGroup size="lg">
                            <InputLeftElement pointerEvents="none" children={<Icon as={FiLock} color="gray.400" />} />
                            <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 1px var(--chakra-colors-brand-500)' }}
                                {...register('password', { required: 'Password is required' })}
                            />
                            <InputRightElement>
                                <IconButton
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    icon={showPassword ? <FiEyeOff /> : <FiEye />}
                                    onClick={() => setShowPassword(!showPassword)}
                                    variant="ghost"
                                    color="gray.400"
                                    _hover={{ color: "brand.600" }}
                                    size="sm"
                                />
                            </InputRightElement>
                        </InputGroup>
                        <FormErrorMessage>{errors.password && errors.password.message}</FormErrorMessage>
                    </FormControl>

                    <HStack justify="space-between" w="100%">
                        <Checkbox colorScheme="brand" defaultChecked>Remember me</Checkbox>
                        <Link color="brand.600" fontSize="sm" fontWeight="600">Forgot password?</Link>
                    </HStack>
                </VStack>

                <Button
                    size="lg"
                    colorScheme="brand"
                    isLoading={isSubmitting}
                    type="submit"
                    w="100%"
                    fontSize="md"
                    h="50px"
                    _hover={{ bg: 'brand.600', transform: 'translateY(-1px)', shadow: 'md' }}
                    transition="all 0.2s"
                >
                    Sign In
                </Button>

                <Text textAlign="center" fontSize="sm" color="gray.500">
                    Don't have an account? <Link color="brand.600" fontWeight="600">Contact Admin</Link>
                </Text>
            </VStack>
        </Container>
      </Flex>
    </Flex>
  );
};

export default LoginPage;