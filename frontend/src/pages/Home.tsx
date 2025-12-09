import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  Icon,
  Text,
  SimpleGrid,
  VStack,
  HStack,
  Stack,
  Link,
  Circle,
  Card,
  CardBody,
  Badge,
  ScaleFade,
  Avatar,
  AvatarGroup,
  Divider,
  Input
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import Confetti from 'react-confetti';
import { 
  FiFileText, 
  FiCpu, 
  FiAward, 
  FiFacebook, 
  FiTwitter, 
  FiInstagram, 
  FiLinkedin, 
  FiArrowRight,
  FiCheckCircle,
  FiXCircle,
  FiHelpCircle,
  FiStar,
  FiShield,
  FiMail
} from 'react-icons/fi';

const Home = () => {
  const navigate = useNavigate();
  
  // --- BRAIN TEASER STATE ---
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  
  const brainTeaser = {
      question: "Which component is considered the 'Brain' of the computer?",
      options: ["RAM", "Hard Disk", "CPU", "Monitor"],
      correctIndex: 2
  };

  const handleOptionClick = (index: number) => {
      if (selectedOption !== null) return; 
      setSelectedOption(index);
      setIsCorrect(index === brainTeaser.correctIndex);
  };

  // --- STICKY NAVBAR STATE ---
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navBg = isScrolled ? "rgba(255, 255, 255, 0.9)" : "transparent";
  const navColor = isScrolled ? "gray.800" : "white";
  const navShadow = isScrolled ? "sm" : "none";
  const navButtonColor = isScrolled ? "brand" : "whiteAlpha";

  return (
    <Box bg="white" minH="100vh" overflowX="hidden">
      
      {isCorrect && <Confetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={300} />}

      {/* --- NAVBAR --- */}
      <Box 
        position="fixed" 
        top={0} left={0} right={0} zIndex={100} 
        transition="all 0.3s ease"
        bg={navBg}
        backdropFilter={isScrolled ? "blur(10px)" : "none"}
        borderBottom={isScrolled ? "1px solid" : "none"}
        borderColor="gray.100"
        shadow={navShadow}
        py={4}
      >
        <Container maxW="container.xl">
          <Flex justify="space-between" align="center">
            <HStack spacing={3} cursor="pointer" onClick={() => navigate('/')}>
               <Flex align="center" justify="center" w={10} h={10} bg={isScrolled ? "brand.600" : "white"} borderRadius="xl" shadow="md">
                   <Icon as={FiFileText} w={6} h={6} color={isScrolled ? "white" : "brand.600"} />
               </Flex>
               <Heading size="md" color={navColor} letterSpacing="-0.5px">Testday</Heading>
            </HStack>
            
            <HStack spacing={4}>
              <Button 
                variant="ghost" 
                fontSize="sm" 
                fontWeight="600"
                color={isScrolled ? "gray.600" : "whiteAlpha.900"}
                onClick={() => navigate('/login')}
                display={{ base: 'none', sm: 'inline-flex' }} 
                _hover={{ color: isScrolled ? 'brand.600' : 'white', bg: isScrolled ? 'gray.50' : 'whiteAlpha.200' }}
              >
                Admin Login
              </Button>
              <Button 
                size="md" 
                colorScheme={navButtonColor}
                variant="solid"
                bg={isScrolled ? "brand.600" : "white"}
                color={isScrolled ? "white" : "brand.600"}
                px={6} 
                borderRadius="full"
                onClick={() => navigate('/test')}
                shadow={isScrolled ? "lg" : "xl"}
                _hover={{ transform: "translateY(-2px)", shadow: "xl" }}
              >
                Student Portal
              </Button>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* --- HERO SECTION (Dark & Vibrant) --- */}
      {/* Adjusted padding-top (pt) to move content up */}
      <Box 
        bgGradient="linear(to-br, brand.900, blue.900, gray.900)" 
        pt={{ base: 24, md: 28, lg: 32 }} 
        pb={{ base: 32, md: 48 }} 
        position="relative" 
        overflow="hidden"
      >
        {/* Abstract Pattern */}
        <Box 
            position="absolute" inset="0" 
            backgroundImage="radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)"
            backgroundSize="30px 30px"
            opacity={0.3}
        />
        
        {/* Glow Blobs */}
        <Box position="absolute" top="-10%" left="-10%" w="50%" h="50%" bg="brand.500" filter="blur(150px)" opacity={0.3} borderRadius="full" />
        <Box position="absolute" bottom="-10%" right="-10%" w="50%" h="50%" bg="purple.500" filter="blur(150px)" opacity={0.3} borderRadius="full" />

        <Container maxW="container.xl" position="relative" zIndex={10}>
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={{ base: 12, lg: 16 }} alignItems="center">
                
                {/* LEFT: CONTENT (MASSIVE TEXT) */}
                <VStack spacing={8} align={{ base: 'center', lg: 'start' }} textAlign={{ base: 'center', lg: 'left' }}>
                    <Badge 
                        bg="whiteAlpha.200" color="white" px={4} py={2} borderRadius="full" 
                        fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="2px"
                        border="1px solid" borderColor="whiteAlpha.300" backdropFilter="blur(5px)"
                    >
                        ✨ AI-Powered Assessments
                    </Badge>
                    
                    {/* --- HUGE HEADING --- */}
                    <Heading 
                        as="h1" 
                        fontSize={{ base: "4xl", sm: "5xl", md: "6xl", lg: "7xl", xl: "8xl" }}
                        fontWeight="900" 
                        lineHeight="1" 
                        color="white"
                        letterSpacing="-2px"
                    >
                        The Standard for <br />
                        <Text as="span" bgGradient="linear(to-r, brand.200, cyan.300)" bgClip="text">Modern Exams.</Text>
                    </Heading>
                    
                    <Text fontSize={{ base: "lg", md: "xl", lg: "2xl" }} color="whiteAlpha.800" maxW="lg" lineHeight="1.6">
                        Join thousands of educators creating better exams in less time. Secure, reliable, and designed for the future of education.
                    </Text>

                    <Stack direction={{ base: 'column', sm: 'row' }} spacing={4} w={{ base: "full", sm: "auto" }}>
                        <Button 
                            rightIcon={<FiArrowRight />} 
                            bg="white" 
                            color="brand.900"
                            size="lg" 
                            h="16" 
                            px={10} 
                            fontSize="xl"
                            borderRadius="full"
                            onClick={() => navigate('/test')}
                            shadow="2xl"
                            _hover={{ transform: 'translateY(-2px)', shadow: 'dark-lg', bg: "gray.100" }}
                        >
                            Live Test
                        </Button>
                        <Button 
                            variant="outline" 
                            size="lg" 
                            h="16"
                            px={10} 
                            fontSize="xl"
                            borderRadius="full"
                            borderColor="whiteAlpha.400"
                            color="white"
                            onClick={() => navigate('/generator')} 
                            _hover={{ bg: "whiteAlpha.100", borderColor: "white" }}
                        >
                            Exam Paper
                        </Button>
                    </Stack>

                    <HStack spacing={4} pt={4} color="whiteAlpha.900">
                        <AvatarGroup size="sm" max={3} borderColor="brand.800">
                            <Avatar name="Ali" src="https://bit.ly/dan-abramov" />
                            <Avatar name="Sara" src="https://bit.ly/prosper-baba" />
                            <Avatar name="Zain" src="https://bit.ly/code-beast" />
                        </AvatarGroup>
                        <VStack align="start" spacing={0}>
                            <HStack spacing={1}>
                                {[1,2,3,4,5].map(i => <Icon key={i} as={FiStar} color="yellow.400" fill="yellow.400" w={3} h={3} />)}
                            </HStack>
                            <Text fontSize="xs" fontWeight="bold">Trusted by 500+ Schools</Text>
                        </VStack>
                    </HStack>
                </VStack>

                {/* RIGHT: FLOATING CARD */}
                <Box w="full" maxW="md" mx="auto" position="relative">
                    <Box position="absolute" inset="-20px" bgGradient="radial(brand.400, transparent)" filter="blur(40px)" opacity={0.4} zIndex={-1} />
                    
                    <Card 
                        borderRadius="3xl" 
                        boxShadow="dark-lg" 
                        bg="white" 
                        border="none"
                        overflow="hidden"
                    >
                        <Box bg="gray.900" p={5}>
                            <HStack justify="space-between">
                                <HStack color="white">
                                    <Icon as={FiHelpCircle} color="brand.300" />
                                    <Text fontWeight="bold" fontSize="sm" letterSpacing="wide">QUICK QUIZ</Text>
                                </HStack>
                                <Badge bg="whiteAlpha.200" color="white" borderRadius="full" px={3}>Live Demo</Badge>
                            </HStack>
                        </Box>
                        <CardBody p={8}>
                            <VStack spacing={6} align="stretch">
                                <Text fontSize="xl" fontWeight="bold" color="gray.800">
                                    {brainTeaser.question}
                                </Text>
                                
                                <VStack spacing={3}>
                                    {brainTeaser.options.map((opt, idx) => {
                                        let bg = "gray.50";
                                        let borderColor = "gray.100";
                                        let icon = null;
                                        let textColor = "gray.600";

                                        if (selectedOption !== null) {
                                            if (idx === brainTeaser.correctIndex) {
                                                bg = "green.50"; borderColor = "green.500"; textColor = "green.800";
                                                icon = <Icon as={FiCheckCircle} color="green.500" />;
                                            } else if (idx === selectedOption) {
                                                bg = "red.50"; borderColor = "red.500"; textColor = "red.800";
                                                icon = <Icon as={FiXCircle} color="red.500" />;
                                            }
                                        }

                                        return (
                                            <Box 
                                                key={idx}
                                                as="button"
                                                disabled={selectedOption !== null}
                                                onClick={() => handleOptionClick(idx)}
                                                w="100%"
                                                textAlign="left"
                                                p={4}
                                                borderRadius="xl"
                                                border="2px solid"
                                                borderColor={borderColor}
                                                bg={bg}
                                                color={textColor}
                                                fontWeight="600"
                                                fontSize="md"
                                                _hover={selectedOption === null ? { borderColor: "brand.500", bg: "white", shadow: "md" } : {}}
                                                transition="all 0.2s"
                                                display="flex"
                                                justifyContent="space-between"
                                                alignItems="center"
                                            >
                                                <Text>{opt}</Text>
                                                {icon}
                                            </Box>
                                        )
                                    })}
                                </VStack>

                                {selectedOption !== null && (
                                    <ScaleFade initialScale={0.9} in={true}>
                                        <Button size="lg" w="full" colorScheme={isCorrect ? "green" : "orange"} onClick={() => navigate('/test')}>
                                            {isCorrect ? "Result: Correct! Take Test" : "Result: Incorrect. Try Again"}
                                        </Button>
                                    </ScaleFade>
                                )}
                            </VStack>
                        </CardBody>
                    </Card>
                </Box>
            </SimpleGrid>
        </Container>
        
        {/* Wave Divider */}
        <Box position="absolute" bottom="0" left="0" w="100%" overflow="hidden" lineHeight="0">
            <svg position="relative" display="block" width="calc(100% + 1.3px)" height="100px" viewBox="0 0 1200 120" preserveAspectRatio="none">
                <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="#FFFFFF"></path>
            </svg>
        </Box>
      </Box>

      {/* --- STATS STRIP --- */}
      <Box py={10} bg="white">
          <Container maxW="container.xl">
              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={8} textAlign="center">
                  <StatItem number="50K+" label="Exams Generated" />
                  <StatItem number="100+" label="Schools Trusted" />
                  <StatItem number="1M+" label="Questions Solved" />
                  <StatItem number="99%" label="Uptime Reliability" />
              </SimpleGrid>
          </Container>
      </Box>

      {/* --- FEATURES --- */}
      <Box bg="gray.50" py={{ base: 20, md: 32 }}>
        <Container maxW="container.xl">
            <VStack spacing={16}>
                <VStack spacing={4} textAlign="center" maxW="2xl">
                    <Text color="brand.600" fontWeight="bold" textTransform="uppercase" letterSpacing="2px">Why Choose Us</Text>
                    <Heading size="2xl" color="gray.900">Everything you need to <br/>ace your exams</Heading>
                    <Text fontSize="lg" color="gray.500">We provide the tools for teachers to create better assessments and for students to achieve better results.</Text>
                </VStack>
                
                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={10} w="full">
                    <FeatureItem 
                        icon={FiAward} 
                        title="Board Standard" 
                        text="Output strictly follows Punjab Board A4 paper patterns ensuring familiarity."
                    />
                    <FeatureItem 
                        icon={FiCpu} 
                        title="AI-Powered Logic" 
                        text="Intelligent sorting and randomization means unique papers every time."
                    />
                    <FeatureItem 
                        icon={FiShield} 
                        title="Secure & Private" 
                        text="Your data is safe with us. We prioritize privacy and security above all."
                    />
                </SimpleGrid>
            </VStack>
        </Container>
      </Box>

      {/* --- FOOTER --- */}
      <Box bg="gray.900" color="gray.400" py={16} borderTop="1px solid" borderColor="gray.800">
        <Container maxW="container.xl">
          <SimpleGrid columns={{ base: 1, md: 4 }} spacing={12}>
            <VStack align="start" spacing={6} gridColumn={{ md: "span 2" }}>
              <HStack>
                 <Box p={1} bg="brand.500" borderRadius="md" color="white">
                    <Icon as={FiFileText} w={6} h={6} />
                 </Box>
                 <Heading size="lg" color="white">Testday</Heading>
              </HStack>
              <Text fontSize="md" maxW="sm" lineHeight="1.8">
                Empowering the next generation of Pakistani scholars through advanced assessment technology.
              </Text>
              
              <HStack spacing={0}>
                  <Input placeholder="Enter your email" bg="gray.800" border="none" borderRightRadius={0} _focus={{ shadow: 'none' }} />
                  <Button colorScheme="brand" borderLeftRadius={0} leftIcon={<Icon as={FiMail} />}>Subscribe</Button>
              </HStack>
            </VStack>

            <VStack align="start" spacing={4}>
                <Text fontWeight="bold" color="white" textTransform="uppercase" letterSpacing="wider">Platform</Text>
                <Link href="/test">Student Portal</Link>
                <Link href="/login">Teacher Login</Link>
                <Link href="#">Features</Link>
                <Link href="#">Pricing</Link>
            </VStack>

            <VStack align="start" spacing={4}>
                <Text fontWeight="bold" color="white" textTransform="uppercase" letterSpacing="wider">Support</Text>
                <Link href="#">Help Center</Link>
                <Link href="#">Contact Us</Link>
                <Link href="#">Terms of Service</Link>
                <Link href="#">Privacy Policy</Link>
            </VStack>
          </SimpleGrid>
          
          <Divider my={10} borderColor="gray.800" />
          
          <Flex justify="space-between" direction={{ base: 'column', md: 'row' }} fontSize="sm">
              <Text>© 2025 testday. All rights reserved.</Text>
              <Text mt={{ base: 4, md: 0 }}>Made with ❤️ for Education</Text>
          </Flex>
        </Container>
      </Box>
    </Box>
  );
};

// --- SUB-COMPONENTS ---

const FeatureItem = ({ icon, title, text }: { icon: any, title: string, text: string }) => (
  <Card borderRadius="2xl" shadow="none" border="1px solid" borderColor="gray.100" h="full" _hover={{ shadow: 'xl', borderColor: 'brand.200', transform: 'translateY(-5px)' }} transition="all 0.3s">
      <CardBody p={8}>
        <Stack spacing={5}>
            <Circle size="60px" bg="brand.50" color="brand.600">
                <Icon as={icon} w={7} h={7} />
            </Circle>
            <Box>
                <Heading size="md" color="gray.900" mb={3}>{title}</Heading>
                <Text color="gray.500" fontSize="md" lineHeight="1.6">{text}</Text>
            </Box>
        </Stack>
      </CardBody>
  </Card>
);

const StatItem = ({ number, label }: { number: string, label: string }) => (
    <VStack>
        <Heading size="2xl" color="brand.600">{number}</Heading>
        <Text fontWeight="bold" color="gray.500">{label}</Text>
    </VStack>
);

const SocialLink = ({ icon }: { icon: any }) => (
  <Link href="#" isExternal _hover={{ color: 'white', transform: 'scale(1.2)' }} transition="all 0.2s">
    <Icon as={icon} w={5} h={5} />
  </Link>
);

export default Home;