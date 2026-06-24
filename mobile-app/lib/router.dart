import 'package:go_router/go_router.dart';
import 'package:technician_alignment/screens/permission_screen.dart';
import 'package:technician_alignment/screens/login_screen.dart';
import 'package:technician_alignment/screens/home_screen.dart';
import 'package:technician_alignment/screens/face_verification_screen.dart';

// We'll set up a global router instance
final GoRouter appRouter = GoRouter(
  initialLocation: '/permission',
  routes: [
    GoRoute(
      path: '/permission',
      builder: (context, state) => const PermissionScreen(),
    ),
    GoRoute(
      path: '/login',
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: '/home',
      builder: (context, state) => const HomeScreen(),
    ),
    GoRoute(
      path: '/face-verification/:jobId',
      builder: (context, state) => FaceVerificationScreen(
        jobId: state.pathParameters['jobId']!,
      ),
    ),
  ],
);
