import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_hi.dart';
import 'app_localizations_ur.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('hi'),
    Locale('ur'),
  ];

  /// No description provided for @appTitle.
  ///
  /// In en, this message translates to:
  /// **'Job Assistant'**
  String get appTitle;

  /// No description provided for @loginWelcome.
  ///
  /// In en, this message translates to:
  /// **'Welcome Back'**
  String get loginWelcome;

  /// No description provided for @loginSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Login to access your dashboard.'**
  String get loginSubtitle;

  /// No description provided for @emailLabel.
  ///
  /// In en, this message translates to:
  /// **'Email Address'**
  String get emailLabel;

  /// No description provided for @passwordLabel.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get passwordLabel;

  /// No description provided for @loginButton.
  ///
  /// In en, this message translates to:
  /// **'LOGIN'**
  String get loginButton;

  /// No description provided for @forgotPassword.
  ///
  /// In en, this message translates to:
  /// **'Forgot Password?'**
  String get forgotPassword;

  /// No description provided for @homeOverview.
  ///
  /// In en, this message translates to:
  /// **'Summary'**
  String get homeOverview;

  /// No description provided for @homeTasks.
  ///
  /// In en, this message translates to:
  /// **'Your Work'**
  String get homeTasks;

  /// No description provided for @homeProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get homeProfile;

  /// No description provided for @todaySchedule.
  ///
  /// In en, this message translates to:
  /// **'Today\'s Schedule'**
  String get todaySchedule;

  /// No description provided for @activeJobs.
  ///
  /// In en, this message translates to:
  /// **'Active Jobs'**
  String get activeJobs;

  /// No description provided for @completedJobs.
  ///
  /// In en, this message translates to:
  /// **'Completed Jobs'**
  String get completedJobs;

  /// No description provided for @assignedJobs.
  ///
  /// In en, this message translates to:
  /// **'Assigned Jobs'**
  String get assignedJobs;

  /// No description provided for @checkIn.
  ///
  /// In en, this message translates to:
  /// **'Arrived at location'**
  String get checkIn;

  /// No description provided for @startWork.
  ///
  /// In en, this message translates to:
  /// **'Begin Job'**
  String get startWork;

  /// No description provided for @completeWork.
  ///
  /// In en, this message translates to:
  /// **'Finish Job'**
  String get completeWork;

  /// No description provided for @contactOutlet.
  ///
  /// In en, this message translates to:
  /// **'Contact Outlet'**
  String get contactOutlet;

  /// No description provided for @getDirections.
  ///
  /// In en, this message translates to:
  /// **'Get Directions'**
  String get getDirections;

  /// No description provided for @jobStatus.
  ///
  /// In en, this message translates to:
  /// **'Status:'**
  String get jobStatus;

  /// No description provided for @checklistTitle.
  ///
  /// In en, this message translates to:
  /// **'Job Checklist'**
  String get checklistTitle;

  /// No description provided for @submitChecklist.
  ///
  /// In en, this message translates to:
  /// **'Send Answers'**
  String get submitChecklist;

  /// No description provided for @photoProof.
  ///
  /// In en, this message translates to:
  /// **'Need a Photo'**
  String get photoProof;

  /// No description provided for @takePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take a Picture'**
  String get takePhoto;

  /// No description provided for @language.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get language;

  /// No description provided for @logout.
  ///
  /// In en, this message translates to:
  /// **'Logout'**
  String get logout;

  /// No description provided for @jobDetails.
  ///
  /// In en, this message translates to:
  /// **'Job Details'**
  String get jobDetails;

  /// No description provided for @unknownOutlet.
  ///
  /// In en, this message translates to:
  /// **'Unknown Outlet'**
  String get unknownOutlet;

  /// No description provided for @noAddressProvided.
  ///
  /// In en, this message translates to:
  /// **'No address provided'**
  String get noAddressProvided;

  /// No description provided for @instructions.
  ///
  /// In en, this message translates to:
  /// **'Instructions'**
  String get instructions;

  /// No description provided for @noInstructionsProvided.
  ///
  /// In en, this message translates to:
  /// **'No specific instructions provided.'**
  String get noInstructionsProvided;

  /// No description provided for @navigateToOutlet.
  ///
  /// In en, this message translates to:
  /// **'Navigate to Outlet'**
  String get navigateToOutlet;

  /// No description provided for @outletDetails.
  ///
  /// In en, this message translates to:
  /// **'Outlet Details'**
  String get outletDetails;

  /// No description provided for @startJourney.
  ///
  /// In en, this message translates to:
  /// **'Start Journey'**
  String get startJourney;

  /// No description provided for @openChecklist.
  ///
  /// In en, this message translates to:
  /// **'Open Checklist'**
  String get openChecklist;

  /// No description provided for @statePending.
  ///
  /// In en, this message translates to:
  /// **'Pending'**
  String get statePending;

  /// No description provided for @stateCreated.
  ///
  /// In en, this message translates to:
  /// **'New'**
  String get stateCreated;

  /// No description provided for @stateAssigned.
  ///
  /// In en, this message translates to:
  /// **'Given to you'**
  String get stateAssigned;

  /// No description provided for @stateAccepted.
  ///
  /// In en, this message translates to:
  /// **'Accepted'**
  String get stateAccepted;

  /// No description provided for @stateOnTheWay.
  ///
  /// In en, this message translates to:
  /// **'On the way'**
  String get stateOnTheWay;

  /// No description provided for @stateAtLocation.
  ///
  /// In en, this message translates to:
  /// **'At Location'**
  String get stateAtLocation;

  /// No description provided for @stateInProgress.
  ///
  /// In en, this message translates to:
  /// **'In Progress'**
  String get stateInProgress;

  /// No description provided for @stateOnHold.
  ///
  /// In en, this message translates to:
  /// **'On Hold'**
  String get stateOnHold;

  /// No description provided for @stateAwaitingConfirmation.
  ///
  /// In en, this message translates to:
  /// **'Waiting for Approval'**
  String get stateAwaitingConfirmation;

  /// No description provided for @stateCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get stateCompleted;

  /// No description provided for @stateQRIssued.
  ///
  /// In en, this message translates to:
  /// **'QR Issued'**
  String get stateQRIssued;

  /// No description provided for @stateOnboarded.
  ///
  /// In en, this message translates to:
  /// **'Joined'**
  String get stateOnboarded;

  /// No description provided for @stateAwaitingRating.
  ///
  /// In en, this message translates to:
  /// **'Waiting for Feedback'**
  String get stateAwaitingRating;

  /// No description provided for @stateCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get stateCancelled;

  /// No description provided for @generalJob.
  ///
  /// In en, this message translates to:
  /// **'General Job'**
  String get generalJob;

  /// No description provided for @noJobsAvailable.
  ///
  /// In en, this message translates to:
  /// **'No jobs available.'**
  String get noJobsAvailable;

  /// No description provided for @unscheduled.
  ///
  /// In en, this message translates to:
  /// **'Unscheduled'**
  String get unscheduled;

  /// No description provided for @code.
  ///
  /// In en, this message translates to:
  /// **'Code'**
  String get code;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @submit.
  ///
  /// In en, this message translates to:
  /// **'Submit'**
  String get submit;

  /// No description provided for @enterCode.
  ///
  /// In en, this message translates to:
  /// **'Enter Code'**
  String get enterCode;

  /// No description provided for @startWorkInstruction.
  ///
  /// In en, this message translates to:
  /// **'Please ask the store staff for the start code.'**
  String get startWorkInstruction;

  /// No description provided for @completeWorkInstruction.
  ///
  /// In en, this message translates to:
  /// **'Please ask the store staff for the finish code.'**
  String get completeWorkInstruction;

  /// No description provided for @couldNotLaunchMap.
  ///
  /// In en, this message translates to:
  /// **'Could not launch maps'**
  String get couldNotLaunchMap;

  /// No description provided for @couldNotLaunchPhone.
  ///
  /// In en, this message translates to:
  /// **'Could not launch phone dialer'**
  String get couldNotLaunchPhone;

  /// No description provided for @locationNotAvailable.
  ///
  /// In en, this message translates to:
  /// **'Location not available for this outlet'**
  String get locationNotAvailable;

  /// No description provided for @uploadingPhoto.
  ///
  /// In en, this message translates to:
  /// **'Saving picture...'**
  String get uploadingPhoto;

  /// No description provided for @photoSaved.
  ///
  /// In en, this message translates to:
  /// **'Picture Saved'**
  String get photoSaved;

  /// No description provided for @noChecklistRequired.
  ///
  /// In en, this message translates to:
  /// **'No checklist required for this job.'**
  String get noChecklistRequired;

  /// No description provided for @retakePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take Picture Again'**
  String get retakePhoto;

  /// No description provided for @markAsDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get markAsDone;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settings;

  /// No description provided for @helpAndSupport.
  ///
  /// In en, this message translates to:
  /// **'Help & Support'**
  String get helpAndSupport;

  /// No description provided for @actionNew.
  ///
  /// In en, this message translates to:
  /// **'New'**
  String get actionNew;

  /// No description provided for @actionScan.
  ///
  /// In en, this message translates to:
  /// **'Scan'**
  String get actionScan;

  /// No description provided for @actionReports.
  ///
  /// In en, this message translates to:
  /// **'Reports'**
  String get actionReports;

  /// No description provided for @actionTools.
  ///
  /// In en, this message translates to:
  /// **'Tools'**
  String get actionTools;

  /// No description provided for @actionAcceptJob.
  ///
  /// In en, this message translates to:
  /// **'Take Job'**
  String get actionAcceptJob;

  /// No description provided for @actionPutOnHold.
  ///
  /// In en, this message translates to:
  /// **'Pause'**
  String get actionPutOnHold;

  /// No description provided for @actionResumeWork.
  ///
  /// In en, this message translates to:
  /// **'Resume'**
  String get actionResumeWork;

  /// No description provided for @seeAll.
  ///
  /// In en, this message translates to:
  /// **'See All'**
  String get seeAll;

  /// No description provided for @noAssignedJobs.
  ///
  /// In en, this message translates to:
  /// **'You don\'t have any tasks right now.'**
  String get noAssignedJobs;

  /// No description provided for @openAppSettings.
  ///
  /// In en, this message translates to:
  /// **'OPEN APP SETTINGS'**
  String get openAppSettings;

  /// No description provided for @grantPermission.
  ///
  /// In en, this message translates to:
  /// **'GRANT PERMISSION'**
  String get grantPermission;

  /// No description provided for @requests.
  ///
  /// In en, this message translates to:
  /// **'Requests'**
  String get requests;

  /// No description provided for @todaysOverview.
  ///
  /// In en, this message translates to:
  /// **'Today\'s Overview'**
  String get todaysOverview;

  /// No description provided for @statActive.
  ///
  /// In en, this message translates to:
  /// **'Ongoing'**
  String get statActive;

  /// No description provided for @statPriority.
  ///
  /// In en, this message translates to:
  /// **'Importance'**
  String get statPriority;

  /// No description provided for @statDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get statDone;

  /// No description provided for @dailyProgress.
  ///
  /// In en, this message translates to:
  /// **'Daily Progress'**
  String get dailyProgress;

  /// No description provided for @jobsText.
  ///
  /// In en, this message translates to:
  /// **'Jobs'**
  String get jobsText;

  /// No description provided for @myAgenda.
  ///
  /// In en, this message translates to:
  /// **'My Agenda'**
  String get myAgenda;

  /// No description provided for @nextUp.
  ///
  /// In en, this message translates to:
  /// **'NEXT UP'**
  String get nextUp;

  /// No description provided for @upcomingTasks.
  ///
  /// In en, this message translates to:
  /// **'Upcoming Tasks'**
  String get upcomingTasks;

  /// No description provided for @onShift.
  ///
  /// In en, this message translates to:
  /// **'Working'**
  String get onShift;

  /// No description provided for @shiftDuration.
  ///
  /// In en, this message translates to:
  /// **'Duration:'**
  String get shiftDuration;

  /// No description provided for @offDuty.
  ///
  /// In en, this message translates to:
  /// **'Not Working'**
  String get offDuty;

  /// No description provided for @punchInPrompt.
  ///
  /// In en, this message translates to:
  /// **'Tap here to start your day.'**
  String get punchInPrompt;

  /// No description provided for @allDone.
  ///
  /// In en, this message translates to:
  /// **'All done!'**
  String get allDone;

  /// No description provided for @noAssignedTasks.
  ///
  /// In en, this message translates to:
  /// **'You have no tasks to do.'**
  String get noAssignedTasks;

  /// No description provided for @tasksText.
  ///
  /// In en, this message translates to:
  /// **'tasks'**
  String get tasksText;

  /// No description provided for @estTime.
  ///
  /// In en, this message translates to:
  /// **'Est. 1.5 hrs'**
  String get estTime;

  /// No description provided for @overdue.
  ///
  /// In en, this message translates to:
  /// **'OVERDUE'**
  String get overdue;

  /// No description provided for @viewFullDetails.
  ///
  /// In en, this message translates to:
  /// **'View full details'**
  String get viewFullDetails;

  /// No description provided for @today.
  ///
  /// In en, this message translates to:
  /// **'Today'**
  String get today;

  /// No description provided for @enjoyFreeTime.
  ///
  /// In en, this message translates to:
  /// **'Enjoy your free time!'**
  String get enjoyFreeTime;

  /// No description provided for @assignExternal.
  ///
  /// In en, this message translates to:
  /// **'Give to outside worker'**
  String get assignExternal;

  /// No description provided for @requestInternal.
  ///
  /// In en, this message translates to:
  /// **'Ask our team'**
  String get requestInternal;

  /// No description provided for @noActiveJobs.
  ///
  /// In en, this message translates to:
  /// **'No ongoing tasks'**
  String get noActiveJobs;

  /// No description provided for @featureComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Service Requests feature coming soon.'**
  String get featureComingSoon;

  /// No description provided for @vendorOnboarding.
  ///
  /// In en, this message translates to:
  /// **'Outside Worker Setup'**
  String get vendorOnboarding;

  /// No description provided for @jobCreatedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Task Created Successfully!'**
  String get jobCreatedSuccessfully;

  /// No description provided for @qrCodeInstruction.
  ///
  /// In en, this message translates to:
  /// **'Show this QR code to the outside worker to scan and start.'**
  String get qrCodeInstruction;

  /// No description provided for @assignExternalVendor.
  ///
  /// In en, this message translates to:
  /// **'Give task to outside worker'**
  String get assignExternalVendor;

  /// No description provided for @assignVendorInstruction.
  ///
  /// In en, this message translates to:
  /// **'What will the outside worker do? After saving, show them the QR code.'**
  String get assignVendorInstruction;

  /// No description provided for @jobCategory.
  ///
  /// In en, this message translates to:
  /// **'Job Category'**
  String get jobCategory;

  /// No description provided for @taskDescription.
  ///
  /// In en, this message translates to:
  /// **'Task Description'**
  String get taskDescription;

  /// No description provided for @pleaseSelectCategory.
  ///
  /// In en, this message translates to:
  /// **'Please select a job category'**
  String get pleaseSelectCategory;

  /// No description provided for @done.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get done;

  /// No description provided for @quickActions.
  ///
  /// In en, this message translates to:
  /// **'Quick Actions'**
  String get quickActions;

  /// No description provided for @understood.
  ///
  /// In en, this message translates to:
  /// **'Got it'**
  String get understood;

  /// No description provided for @close.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get close;

  /// No description provided for @dismiss.
  ///
  /// In en, this message translates to:
  /// **'CLOSE'**
  String get dismiss;

  /// No description provided for @noInternetConnection.
  ///
  /// In en, this message translates to:
  /// **'No Internet Connection'**
  String get noInternetConnection;

  /// No description provided for @checkNetwork.
  ///
  /// In en, this message translates to:
  /// **'Please check your internet and try again.'**
  String get checkNetwork;

  /// No description provided for @actionBlocked.
  ///
  /// In en, this message translates to:
  /// **'Action Blocked'**
  String get actionBlocked;

  /// No description provided for @somethingWentWrong.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong'**
  String get somethingWentWrong;

  /// No description provided for @accountLocked.
  ///
  /// In en, this message translates to:
  /// **'Account Blocked'**
  String get accountLocked;

  /// No description provided for @searchHint.
  ///
  /// In en, this message translates to:
  /// **'Search alignments, equipment...'**
  String get searchHint;

  /// No description provided for @greetingMorning.
  ///
  /// In en, this message translates to:
  /// **'Good Morning,'**
  String get greetingMorning;

  /// No description provided for @greetingAfternoon.
  ///
  /// In en, this message translates to:
  /// **'Good Afternoon,'**
  String get greetingAfternoon;

  /// No description provided for @greetingEvening.
  ///
  /// In en, this message translates to:
  /// **'Good Evening,'**
  String get greetingEvening;

  /// No description provided for @greetingNight.
  ///
  /// In en, this message translates to:
  /// **'Good Night,'**
  String get greetingNight;

  /// No description provided for @homeNav.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get homeNav;

  /// No description provided for @jobsNav.
  ///
  /// In en, this message translates to:
  /// **'Jobs'**
  String get jobsNav;

  /// No description provided for @defaultTechnicianName.
  ///
  /// In en, this message translates to:
  /// **'Technician'**
  String get defaultTechnicianName;

  /// No description provided for @recentAlignments.
  ///
  /// In en, this message translates to:
  /// **'Recent Work'**
  String get recentAlignments;

  /// No description provided for @scheduleNav.
  ///
  /// In en, this message translates to:
  /// **'Schedule'**
  String get scheduleNav;

  /// No description provided for @unscheduledJobs.
  ///
  /// In en, this message translates to:
  /// **'Unscheduled Jobs'**
  String get unscheduledJobs;

  /// No description provided for @noJobsOnDate.
  ///
  /// In en, this message translates to:
  /// **'No jobs scheduled for this date.'**
  String get noJobsOnDate;

  /// No description provided for @updateProfile.
  ///
  /// In en, this message translates to:
  /// **'Update Profile'**
  String get updateProfile;

  /// No description provided for @changePassword.
  ///
  /// In en, this message translates to:
  /// **'Change Password'**
  String get changePassword;

  /// No description provided for @currentPassword.
  ///
  /// In en, this message translates to:
  /// **'Current Password'**
  String get currentPassword;

  /// No description provided for @newPassword.
  ///
  /// In en, this message translates to:
  /// **'New Password'**
  String get newPassword;

  /// No description provided for @confirmPassword.
  ///
  /// In en, this message translates to:
  /// **'Confirm Password'**
  String get confirmPassword;

  /// No description provided for @passwordMismatch.
  ///
  /// In en, this message translates to:
  /// **'Passwords do not match'**
  String get passwordMismatch;

  /// No description provided for @saveChanges.
  ///
  /// In en, this message translates to:
  /// **'Save Changes'**
  String get saveChanges;

  /// No description provided for @passwordLengthError.
  ///
  /// In en, this message translates to:
  /// **'Password must be at least 6 characters'**
  String get passwordLengthError;

  /// No description provided for @nameEmptyError.
  ///
  /// In en, this message translates to:
  /// **'Name cannot be empty'**
  String get nameEmptyError;

  /// No description provided for @profileUpdated.
  ///
  /// In en, this message translates to:
  /// **'Profile updated successfully'**
  String get profileUpdated;

  /// No description provided for @passwordUpdated.
  ///
  /// In en, this message translates to:
  /// **'Password updated successfully'**
  String get passwordUpdated;

  /// No description provided for @requestNewOtp.
  ///
  /// In en, this message translates to:
  /// **'Request New OTP'**
  String get requestNewOtp;

  /// No description provided for @newOtpRequested.
  ///
  /// In en, this message translates to:
  /// **'New OTP requested'**
  String get newOtpRequested;

  /// No description provided for @requiredBadge.
  ///
  /// In en, this message translates to:
  /// **'Required'**
  String get requiredBadge;

  /// No description provided for @tapToMarkDone.
  ///
  /// In en, this message translates to:
  /// **'Tap to Mark Done'**
  String get tapToMarkDone;

  /// No description provided for @upload.
  ///
  /// In en, this message translates to:
  /// **'Upload'**
  String get upload;

  /// No description provided for @capture.
  ///
  /// In en, this message translates to:
  /// **'Capture'**
  String get capture;

  /// No description provided for @retake.
  ///
  /// In en, this message translates to:
  /// **'Retake'**
  String get retake;

  /// No description provided for @tabPending.
  ///
  /// In en, this message translates to:
  /// **'Pending'**
  String get tabPending;

  /// No description provided for @tabActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get tabActive;

  /// No description provided for @tabCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get tabCompleted;

  /// No description provided for @noPendingJobs.
  ///
  /// In en, this message translates to:
  /// **'No waiting tasks'**
  String get noPendingJobs;

  /// No description provided for @caughtUp.
  ///
  /// In en, this message translates to:
  /// **'You are all caught up!'**
  String get caughtUp;

  /// No description provided for @readyForNextTask.
  ///
  /// In en, this message translates to:
  /// **'Ready for your next task?'**
  String get readyForNextTask;

  /// No description provided for @noCompletedJobs.
  ///
  /// In en, this message translates to:
  /// **'No finished tasks'**
  String get noCompletedJobs;

  /// No description provided for @completedWorkAppearsHere.
  ///
  /// In en, this message translates to:
  /// **'Your finished work will show up here.'**
  String get completedWorkAppearsHere;

  /// No description provided for @filterComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Filter feature coming soon!'**
  String get filterComingSoon;

  /// No description provided for @attendance.
  ///
  /// In en, this message translates to:
  /// **'Attendance'**
  String get attendance;

  /// No description provided for @faceVerificationUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Face verification unavailable'**
  String get faceVerificationUnavailable;

  /// No description provided for @positionYourFace.
  ///
  /// In en, this message translates to:
  /// **'Position your face'**
  String get positionYourFace;

  /// No description provided for @cameraUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Camera unavailable'**
  String get cameraUnavailable;

  /// No description provided for @faceDetectedVerifying.
  ///
  /// In en, this message translates to:
  /// **'Face detected — verifying...'**
  String get faceDetectedVerifying;

  /// No description provided for @identityVerified.
  ///
  /// In en, this message translates to:
  /// **'Identity verified ✓'**
  String get identityVerified;

  /// No description provided for @faceNotRecognized.
  ///
  /// In en, this message translates to:
  /// **'Face not recognized'**
  String get faceNotRecognized;

  /// No description provided for @punchOutRecorded.
  ///
  /// In en, this message translates to:
  /// **'Ended work successfully!'**
  String get punchOutRecorded;

  /// No description provided for @punchInRecorded.
  ///
  /// In en, this message translates to:
  /// **'Started work successfully!'**
  String get punchInRecorded;

  /// No description provided for @manualPunchOutRecorded.
  ///
  /// In en, this message translates to:
  /// **'Ended work manually.'**
  String get manualPunchOutRecorded;

  /// No description provided for @manualPunchInRecorded.
  ///
  /// In en, this message translates to:
  /// **'Started work manually.'**
  String get manualPunchInRecorded;

  /// No description provided for @failedToRecordManualPunch.
  ///
  /// In en, this message translates to:
  /// **'Failed to record manual punch.'**
  String get failedToRecordManualPunch;

  /// No description provided for @punchFailedTryAgain.
  ///
  /// In en, this message translates to:
  /// **'Punch failed. Try again.'**
  String get punchFailedTryAgain;

  /// No description provided for @manualOverride.
  ///
  /// In en, this message translates to:
  /// **'Manual Entry'**
  String get manualOverride;

  /// No description provided for @overrideReasonDesc.
  ///
  /// In en, this message translates to:
  /// **'Location or face verification failed. Provide a reason and photo for audit.'**
  String get overrideReasonDesc;

  /// No description provided for @reason.
  ///
  /// In en, this message translates to:
  /// **'Reason'**
  String get reason;

  /// No description provided for @capturePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take Picture'**
  String get capturePhoto;

  /// No description provided for @photoCaptured.
  ///
  /// In en, this message translates to:
  /// **'Picture Taken ✓'**
  String get photoCaptured;

  /// No description provided for @enrollYourFace.
  ///
  /// In en, this message translates to:
  /// **'Enroll Your Face'**
  String get enrollYourFace;

  /// No description provided for @faceEnrolledSuccess.
  ///
  /// In en, this message translates to:
  /// **'Face enrolled successfully!'**
  String get faceEnrolledSuccess;

  /// No description provided for @onShiftFor.
  ///
  /// In en, this message translates to:
  /// **'Working for'**
  String get onShiftFor;

  /// No description provided for @slideToPunchIn.
  ///
  /// In en, this message translates to:
  /// **'Slide to Start Work'**
  String get slideToPunchIn;

  /// No description provided for @slideToPunchOut.
  ///
  /// In en, this message translates to:
  /// **'Slide to End Work'**
  String get slideToPunchOut;

  /// No description provided for @processing.
  ///
  /// In en, this message translates to:
  /// **'Processing...'**
  String get processing;

  /// No description provided for @noPunchesToday.
  ///
  /// In en, this message translates to:
  /// **'No punches today'**
  String get noPunchesToday;

  /// No description provided for @todaysActivity.
  ///
  /// In en, this message translates to:
  /// **'Today\'s Activity'**
  String get todaysActivity;

  /// No description provided for @cannotComplete.
  ///
  /// In en, this message translates to:
  /// **'Cannot Complete Task'**
  String get cannotComplete;

  /// No description provided for @provideReason.
  ///
  /// In en, this message translates to:
  /// **'Please provide a reason why this task cannot be completed.'**
  String get provideReason;

  /// No description provided for @photoProofRequired.
  ///
  /// In en, this message translates to:
  /// **'A photo proof is required.'**
  String get photoProofRequired;

  /// No description provided for @submitSkip.
  ///
  /// In en, this message translates to:
  /// **'Submit Skip'**
  String get submitSkip;

  /// No description provided for @taskSkipped.
  ///
  /// In en, this message translates to:
  /// **'Task Skipped'**
  String get taskSkipped;

  /// No description provided for @undoSkip.
  ///
  /// In en, this message translates to:
  /// **'Undo Skip'**
  String get undoSkip;

  /// No description provided for @expenseSubmittedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Bill sent successfully'**
  String get expenseSubmittedSuccessfully;

  /// No description provided for @addExpense.
  ///
  /// In en, this message translates to:
  /// **'Add Bill/Cost'**
  String get addExpense;

  /// No description provided for @expenseDetails.
  ///
  /// In en, this message translates to:
  /// **'What did you buy?'**
  String get expenseDetails;

  /// No description provided for @receiptProof.
  ///
  /// In en, this message translates to:
  /// **'Picture of Bill'**
  String get receiptProof;

  /// No description provided for @camera.
  ///
  /// In en, this message translates to:
  /// **'Camera'**
  String get camera;

  /// No description provided for @gallery.
  ///
  /// In en, this message translates to:
  /// **'Gallery'**
  String get gallery;

  /// No description provided for @submitExpense.
  ///
  /// In en, this message translates to:
  /// **'Send Bill'**
  String get submitExpense;

  /// No description provided for @addTechnicianUpdate.
  ///
  /// In en, this message translates to:
  /// **'Add a Note'**
  String get addTechnicianUpdate;

  /// No description provided for @title.
  ///
  /// In en, this message translates to:
  /// **'Title'**
  String get title;

  /// No description provided for @detailsOptional.
  ///
  /// In en, this message translates to:
  /// **'More details (If any)'**
  String get detailsOptional;

  /// No description provided for @addPhotos.
  ///
  /// In en, this message translates to:
  /// **'Add Photos'**
  String get addPhotos;

  /// No description provided for @submitUpdate.
  ///
  /// In en, this message translates to:
  /// **'Save Note'**
  String get submitUpdate;

  /// No description provided for @k1h10m.
  ///
  /// In en, this message translates to:
  /// **'शिफ्ट अवधि: 1h 10m'**
  String get k1h10m;

  /// No description provided for @k1017Am.
  ///
  /// In en, this message translates to:
  /// **'10:17 AM → सक्रिय'**
  String get k1017Am;

  /// No description provided for @k1h10m1.
  ///
  /// In en, this message translates to:
  /// **'1h 10m'**
  String get k1h10m1;

  /// No description provided for @refiningWithAi.
  ///
  /// In en, this message translates to:
  /// **'Refining with AI...'**
  String get refiningWithAi;

  /// No description provided for @slaBreachRiskImmediateAttentionRequired.
  ///
  /// In en, this message translates to:
  /// **'Running late • Needs your attention now'**
  String get slaBreachRiskImmediateAttentionRequired;

  /// No description provided for @todayAtAGlance.
  ///
  /// In en, this message translates to:
  /// **'TODAY AT A GLANCE'**
  String get todayAtAGlance;

  /// No description provided for @highPriority.
  ///
  /// In en, this message translates to:
  /// **'HIGH PRIORITY'**
  String get highPriority;

  /// No description provided for @accept.
  ///
  /// In en, this message translates to:
  /// **'Accept'**
  String get accept;

  /// No description provided for @kContinue.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get kContinue;

  /// No description provided for @jobInformation.
  ///
  /// In en, this message translates to:
  /// **'Job Information'**
  String get jobInformation;

  /// No description provided for @goToActionPage.
  ///
  /// In en, this message translates to:
  /// **'Go to Action Page'**
  String get goToActionPage;

  /// No description provided for @myExpenses.
  ///
  /// In en, this message translates to:
  /// **'My Bills'**
  String get myExpenses;

  /// No description provided for @noExpensesFound.
  ///
  /// In en, this message translates to:
  /// **'No bills found.'**
  String get noExpensesFound;

  /// No description provided for @faceEnrollment.
  ///
  /// In en, this message translates to:
  /// **'Set up Face Scan'**
  String get faceEnrollment;

  /// No description provided for @weNeedToCaptureYourFaceForSecurePunchinVerificationThisDataStaysOnYourDevice.
  ///
  /// In en, this message translates to:
  /// **'We need to scan your face so you can check in easily. This is kept safe on your phone.'**
  String
  get weNeedToCaptureYourFaceForSecurePunchinVerificationThisDataStaysOnYourDevice;

  /// No description provided for @biometricCheckin.
  ///
  /// In en, this message translates to:
  /// **'Face Scan Check-In'**
  String get biometricCheckin;

  /// No description provided for @youHaveArrivedAtTheJobSitePleaseVerifyYourIdentityToCheckin.
  ///
  /// In en, this message translates to:
  /// **'You have arrived. Please scan your face to check in.'**
  String get youHaveArrivedAtTheJobSitePleaseVerifyYourIdentityToCheckin;

  /// No description provided for @putJobOnHold.
  ///
  /// In en, this message translates to:
  /// **'Pause Job'**
  String get putJobOnHold;

  /// No description provided for @pleaseProvideAReasonForPausingThisJobSinceYouAreLeavingTheOutletGeofenceAPhotoIsRequiredForVerification.
  ///
  /// In en, this message translates to:
  /// **'Why are you pausing? Since you are leaving the location, please take a photo.'**
  String
  get pleaseProvideAReasonForPausingThisJobSinceYouAreLeavingTheOutletGeofenceAPhotoIsRequiredForVerification;

  /// No description provided for @jobIsOverdue.
  ///
  /// In en, this message translates to:
  /// **'Job is late'**
  String get jobIsOverdue;

  /// No description provided for @thisJobExceededItsDeadlinePleaseProvideAMandatoryReasonBeforeCompletingTheWork.
  ///
  /// In en, this message translates to:
  /// **'This job is late. Please tell us why before finishing it.'**
  String
  get thisJobExceededItsDeadlinePleaseProvideAMandatoryReasonBeforeCompletingTheWork;

  /// No description provided for @logManualTime.
  ///
  /// In en, this message translates to:
  /// **'Log Manual Time'**
  String get logManualTime;

  /// No description provided for @startTime.
  ///
  /// In en, this message translates to:
  /// **'Start Time'**
  String get startTime;

  /// No description provided for @timeLoggedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Time logged successfully!'**
  String get timeLoggedSuccessfully;

  /// No description provided for @save.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get save;

  /// No description provided for @actionRequiredOverdue.
  ///
  /// In en, this message translates to:
  /// **'Action Required: Overdue'**
  String get actionRequiredOverdue;

  /// No description provided for @thisJobIsPastItsScheduledDeadlinePleaseCompleteItAsSoonAsPossible.
  ///
  /// In en, this message translates to:
  /// **'This job is past its scheduled deadline. Please complete it as soon as possible.'**
  String get thisJobIsPastItsScheduledDeadlinePleaseCompleteItAsSoonAsPossible;

  /// No description provided for @call.
  ///
  /// In en, this message translates to:
  /// **'Call'**
  String get call;

  /// No description provided for @location.
  ///
  /// In en, this message translates to:
  /// **'Location'**
  String get location;

  /// No description provided for @taskProgress.
  ///
  /// In en, this message translates to:
  /// **'Task Progress'**
  String get taskProgress;

  /// No description provided for @signingIn.
  ///
  /// In en, this message translates to:
  /// **'Signing in...'**
  String get signingIn;

  /// No description provided for @biometricSessionExpiredPleaseEnterPassword.
  ///
  /// In en, this message translates to:
  /// **'Face scan time ended. Please enter your password.'**
  String get biometricSessionExpiredPleaseEnterPassword;

  /// No description provided for @apiServerSettings.
  ///
  /// In en, this message translates to:
  /// **'App Connection Settings'**
  String get apiServerSettings;

  /// No description provided for @enterCustomApiServerBaseUrlRestartsConnection.
  ///
  /// In en, this message translates to:
  /// **'Change connection address (will restart app):'**
  String get enterCustomApiServerBaseUrlRestartsConnection;

  /// No description provided for @serverUrlResetToDefault.
  ///
  /// In en, this message translates to:
  /// **'Server URL reset to default.'**
  String get serverUrlResetToDefault;

  /// No description provided for @resetDefault.
  ///
  /// In en, this message translates to:
  /// **'Reset Default'**
  String get resetDefault;

  /// No description provided for @en.
  ///
  /// In en, this message translates to:
  /// **'EN'**
  String get en;

  /// No description provided for @hi.
  ///
  /// In en, this message translates to:
  /// **'HI'**
  String get hi;

  /// No description provided for @ur.
  ///
  /// In en, this message translates to:
  /// **'UR'**
  String get ur;

  /// No description provided for @dontHaveAnAccount.
  ///
  /// In en, this message translates to:
  /// **'Don\'t have an account?'**
  String get dontHaveAnAccount;

  /// No description provided for @contactAdmin.
  ///
  /// In en, this message translates to:
  /// **'Contact Admin'**
  String get contactAdmin;

  /// No description provided for @messages.
  ///
  /// In en, this message translates to:
  /// **'Messages'**
  String get messages;

  /// No description provided for @noMessagesYet.
  ///
  /// In en, this message translates to:
  /// **'No messages yet'**
  String get noMessagesYet;

  /// No description provided for @notifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notifications;

  /// No description provided for @markAllRead.
  ///
  /// In en, this message translates to:
  /// **'Mark All Read'**
  String get markAllRead;

  /// No description provided for @noNotifications.
  ///
  /// In en, this message translates to:
  /// **'No notifications'**
  String get noNotifications;

  /// No description provided for @locationRequired.
  ///
  /// In en, this message translates to:
  /// **'Need Location'**
  String get locationRequired;

  /// No description provided for @thisApplicationRequiresAccessToYourLocationToAlignEquipmentCorrectlyYouCannotProceedWithoutGrantingLocationPermission.
  ///
  /// In en, this message translates to:
  /// **'We need your location to know where you are working. You must allow this to continue.'**
  String
  get thisApplicationRequiresAccessToYourLocationToAlignEquipmentCorrectlyYouCannotProceedWithoutGrantingLocationPermission;

  /// No description provided for @locationPermissionIsPermanentlyDeniedPleaseEnableItInAppSettingsToContinue.
  ///
  /// In en, this message translates to:
  /// **'Location is blocked. Please go to your phone settings and allow it.'**
  String
  get locationPermissionIsPermanentlyDeniedPleaseEnableItInAppSettingsToContinue;

  /// No description provided for @personalInformation.
  ///
  /// In en, this message translates to:
  /// **'Personal Information'**
  String get personalInformation;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @preferences.
  ///
  /// In en, this message translates to:
  /// **'Preferences'**
  String get preferences;

  /// No description provided for @english.
  ///
  /// In en, this message translates to:
  /// **'English'**
  String get english;

  /// No description provided for @activity.
  ///
  /// In en, this message translates to:
  /// **'Activity'**
  String get activity;

  /// No description provided for @viewTimesheet.
  ///
  /// In en, this message translates to:
  /// **'View Timesheet'**
  String get viewTimesheet;

  /// No description provided for @reviewYourTrackedHours.
  ///
  /// In en, this message translates to:
  /// **'Review your tracked hours'**
  String get reviewYourTrackedHours;

  /// No description provided for @security.
  ///
  /// In en, this message translates to:
  /// **'Security'**
  String get security;

  /// No description provided for @faceIdForPunch.
  ///
  /// In en, this message translates to:
  /// **'Face ID for Punch'**
  String get faceIdForPunch;

  /// No description provided for @faceReenrolledSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Face re-enrolled successfully!'**
  String get faceReenrolledSuccessfully;

  /// No description provided for @timesheetActivity.
  ///
  /// In en, this message translates to:
  /// **'Your Work Hours'**
  String get timesheetActivity;

  /// No description provided for @monthlyOverview.
  ///
  /// In en, this message translates to:
  /// **'This Month\'s Summary'**
  String get monthlyOverview;

  /// No description provided for @timeline.
  ///
  /// In en, this message translates to:
  /// **'History'**
  String get timeline;

  /// No description provided for @createServiceRequest.
  ///
  /// In en, this message translates to:
  /// **'Report an Issue'**
  String get createServiceRequest;

  /// No description provided for @logANewAdhocJobOrIncident.
  ///
  /// In en, this message translates to:
  /// **'Report a new problem or extra task.'**
  String get logANewAdhocJobOrIncident;

  /// No description provided for @priorityLevel.
  ///
  /// In en, this message translates to:
  /// **'Priority Level'**
  String get priorityLevel;

  /// No description provided for @submitRequest.
  ///
  /// In en, this message translates to:
  /// **'Submit Request'**
  String get submitRequest;

  /// No description provided for @performanceOverview.
  ///
  /// In en, this message translates to:
  /// **'How you\'re doing'**
  String get performanceOverview;

  /// No description provided for @yourStatsForThisWeek.
  ///
  /// In en, this message translates to:
  /// **'Your progress this week.'**
  String get yourStatsForThisWeek;

  /// No description provided for @jobsByDay.
  ///
  /// In en, this message translates to:
  /// **'Jobs by Day'**
  String get jobsByDay;

  /// No description provided for @weeklyTarget.
  ///
  /// In en, this message translates to:
  /// **'Weekly Target'**
  String get weeklyTarget;

  /// No description provided for @enterCodeManually.
  ///
  /// In en, this message translates to:
  /// **'Enter Code Manually'**
  String get enterCodeManually;

  /// No description provided for @mockScanSuccessful.
  ///
  /// In en, this message translates to:
  /// **'Mock Scan Successful'**
  String get mockScanSuccessful;

  /// No description provided for @submit1.
  ///
  /// In en, this message translates to:
  /// **'SUBMIT'**
  String get submit1;

  /// No description provided for @flashToggled.
  ///
  /// In en, this message translates to:
  /// **'Flash toggled'**
  String get flashToggled;

  /// No description provided for @scanEquipmentOrLocationQrCode.
  ///
  /// In en, this message translates to:
  /// **'Scan equipment or location QR code'**
  String get scanEquipmentOrLocationQrCode;

  /// No description provided for @advancedFilters.
  ///
  /// In en, this message translates to:
  /// **'Advanced Filters'**
  String get advancedFilters;

  /// No description provided for @reset.
  ///
  /// In en, this message translates to:
  /// **'Reset'**
  String get reset;

  /// No description provided for @jobType.
  ///
  /// In en, this message translates to:
  /// **'Job Type'**
  String get jobType;

  /// No description provided for @outlet.
  ///
  /// In en, this message translates to:
  /// **'Outlet'**
  String get outlet;

  /// No description provided for @appLocked.
  ///
  /// In en, this message translates to:
  /// **'App Locked'**
  String get appLocked;

  /// No description provided for @authenticateToContinue.
  ///
  /// In en, this message translates to:
  /// **'Authenticate to continue'**
  String get authenticateToContinue;

  /// No description provided for @requireAuthenticationWhenOpeningTheApp.
  ///
  /// In en, this message translates to:
  /// **'Require authentication when opening the app'**
  String get requireAuthenticationWhenOpeningTheApp;

  /// No description provided for @offlineModeSyncingPaused.
  ///
  /// In en, this message translates to:
  /// **'No Internet - Waiting to save'**
  String get offlineModeSyncingPaused;

  /// No description provided for @langHindi.
  ///
  /// In en, this message translates to:
  /// **'हिंदी'**
  String get langHindi;

  /// No description provided for @langUrdu.
  ///
  /// In en, this message translates to:
  /// **'اردو'**
  String get langUrdu;

  /// No description provided for @onDuty.
  ///
  /// In en, this message translates to:
  /// **'ON DUTY'**
  String get onDuty;

  /// No description provided for @punchInOut.
  ///
  /// In en, this message translates to:
  /// **'Start / End Work'**
  String get punchInOut;

  /// No description provided for @viewReport.
  ///
  /// In en, this message translates to:
  /// **'See Report'**
  String get viewReport;

  /// No description provided for @newJobs.
  ///
  /// In en, this message translates to:
  /// **'NEW JOBS'**
  String get newJobs;

  /// No description provided for @activeJobsTitle.
  ///
  /// In en, this message translates to:
  /// **'ACTIVE JOBS'**
  String get activeJobsTitle;

  /// No description provided for @overdueJobs.
  ///
  /// In en, this message translates to:
  /// **'Overdue Jobs'**
  String get overdueJobs;

  /// No description provided for @viewAll.
  ///
  /// In en, this message translates to:
  /// **'View all'**
  String get viewAll;

  /// No description provided for @sinceTime.
  ///
  /// In en, this message translates to:
  /// **'Since {time}'**
  String sinceTime(String time);

  /// No description provided for @overdueJobSingle.
  ///
  /// In en, this message translates to:
  /// **'OVERDUE JOB'**
  String get overdueJobSingle;

  /// No description provided for @overdueJobsPlural.
  ///
  /// In en, this message translates to:
  /// **'OVERDUE JOBS'**
  String get overdueJobsPlural;

  /// No description provided for @outletStatus.
  ///
  /// In en, this message translates to:
  /// **'Outlet Status'**
  String get outletStatus;

  /// No description provided for @operational.
  ///
  /// In en, this message translates to:
  /// **'Operational'**
  String get operational;

  /// No description provided for @jobSummary.
  ///
  /// In en, this message translates to:
  /// **'Job Summary'**
  String get jobSummary;

  /// No description provided for @activeInternal.
  ///
  /// In en, this message translates to:
  /// **'Active Internal'**
  String get activeInternal;

  /// No description provided for @activeExternal.
  ///
  /// In en, this message translates to:
  /// **'Active External'**
  String get activeExternal;

  /// No description provided for @setupGeofence.
  ///
  /// In en, this message translates to:
  /// **'Setup Geofence'**
  String get setupGeofence;

  /// No description provided for @recentActiveJobs.
  ///
  /// In en, this message translates to:
  /// **'Recent Active Jobs'**
  String get recentActiveJobs;

  /// No description provided for @overview.
  ///
  /// In en, this message translates to:
  /// **'Overview'**
  String get overview;

  /// No description provided for @jobBoard.
  ///
  /// In en, this message translates to:
  /// **'Job Board'**
  String get jobBoard;

  /// No description provided for @actionRequiredOnsite.
  ///
  /// In en, this message translates to:
  /// **'Action Required: A technician is on-site and awaiting an OTP code to start a job.'**
  String get actionRequiredOnsite;

  /// No description provided for @view.
  ///
  /// In en, this message translates to:
  /// **'View'**
  String get view;

  /// No description provided for @priorityAndStatus.
  ///
  /// In en, this message translates to:
  /// **'Priority: {priority} • Status: {status}'**
  String priorityAndStatus(String priority, String status);

  /// No description provided for @priorityLabel.
  ///
  /// In en, this message translates to:
  /// **'Priority: {priority}'**
  String priorityLabel(String priority);

  /// No description provided for @internalLabel.
  ///
  /// In en, this message translates to:
  /// **'INTERNAL'**
  String get internalLabel;

  /// No description provided for @externalLabel.
  ///
  /// In en, this message translates to:
  /// **'EXTERNAL'**
  String get externalLabel;

  /// No description provided for @adminOnline.
  ///
  /// In en, this message translates to:
  /// **'Online'**
  String get adminOnline;

  /// No description provided for @adminOutlets.
  ///
  /// In en, this message translates to:
  /// **'Outlets'**
  String get adminOutlets;

  /// No description provided for @adminActiveJobs.
  ///
  /// In en, this message translates to:
  /// **'Active Jobs'**
  String get adminActiveJobs;

  /// No description provided for @locateTechs.
  ///
  /// In en, this message translates to:
  /// **'Locate Techs'**
  String get locateTechs;

  /// No description provided for @onboard.
  ///
  /// In en, this message translates to:
  /// **'Onboard'**
  String get onboard;

  /// No description provided for @createJob.
  ///
  /// In en, this message translates to:
  /// **'Create Job'**
  String get createJob;

  /// No description provided for @operationsAndDispatch.
  ///
  /// In en, this message translates to:
  /// **'Operations & Dispatch'**
  String get operationsAndDispatch;

  /// No description provided for @activeJobFunnel.
  ///
  /// In en, this message translates to:
  /// **'Active Job Funnel'**
  String get activeJobFunnel;

  /// No description provided for @liveMap.
  ///
  /// In en, this message translates to:
  /// **'Live Map'**
  String get liveMap;

  /// No description provided for @team.
  ///
  /// In en, this message translates to:
  /// **'Team'**
  String get team;

  /// No description provided for @priorityUrgent.
  ///
  /// In en, this message translates to:
  /// **'Urgent'**
  String get priorityUrgent;

  /// No description provided for @priorityHigh.
  ///
  /// In en, this message translates to:
  /// **'High'**
  String get priorityHigh;

  /// No description provided for @priorityMedium.
  ///
  /// In en, this message translates to:
  /// **'Medium'**
  String get priorityMedium;

  /// No description provided for @priorityLow.
  ///
  /// In en, this message translates to:
  /// **'Low'**
  String get priorityLow;

  /// No description provided for @priorityNormal.
  ///
  /// In en, this message translates to:
  /// **'Normal'**
  String get priorityNormal;

  /// No description provided for @activePriorityBreakdown.
  ///
  /// In en, this message translates to:
  /// **'Active Priority Breakdown'**
  String get activePriorityBreakdown;

  /// No description provided for @noPriorities.
  ///
  /// In en, this message translates to:
  /// **'No priorities to display'**
  String get noPriorities;

  /// No description provided for @searchJobsPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Search jobs, outlets, types...'**
  String get searchJobsPlaceholder;

  /// No description provided for @filterAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get filterAll;

  /// No description provided for @filterLow.
  ///
  /// In en, this message translates to:
  /// **'Low'**
  String get filterLow;

  /// No description provided for @filterMedium.
  ///
  /// In en, this message translates to:
  /// **'Medium'**
  String get filterMedium;

  /// No description provided for @filterHigh.
  ///
  /// In en, this message translates to:
  /// **'High'**
  String get filterHigh;

  /// No description provided for @filterUrgent.
  ///
  /// In en, this message translates to:
  /// **'Urgent'**
  String get filterUrgent;

  /// No description provided for @filterAssigned.
  ///
  /// In en, this message translates to:
  /// **'Assigned'**
  String get filterAssigned;

  /// No description provided for @filterCreated.
  ///
  /// In en, this message translates to:
  /// **'Created'**
  String get filterCreated;

  /// No description provided for @filterActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get filterActive;

  /// No description provided for @unassignedNeedsAlignment.
  ///
  /// In en, this message translates to:
  /// **'Unassigned (Needs Alignment)'**
  String get unassignedNeedsAlignment;

  /// No description provided for @mapAllOverview.
  ///
  /// In en, this message translates to:
  /// **'All (Overview)'**
  String get mapAllOverview;

  /// No description provided for @techsTransit.
  ///
  /// In en, this message translates to:
  /// **'Techs: Transit'**
  String get techsTransit;

  /// No description provided for @techsOnSite.
  ///
  /// In en, this message translates to:
  /// **'Techs: On Site'**
  String get techsOnSite;

  /// No description provided for @techsIdle.
  ///
  /// In en, this message translates to:
  /// **'Techs: Idle'**
  String get techsIdle;

  /// No description provided for @linkedTicketDetails.
  ///
  /// In en, this message translates to:
  /// **'Linked Ticket Details'**
  String get linkedTicketDetails;

  /// No description provided for @scheduledStart.
  ///
  /// In en, this message translates to:
  /// **'Scheduled Start'**
  String get scheduledStart;

  /// No description provided for @descriptionLabel.
  ///
  /// In en, this message translates to:
  /// **'Description'**
  String get descriptionLabel;

  /// No description provided for @linkedTicket.
  ///
  /// In en, this message translates to:
  /// **'Linked Ticket'**
  String get linkedTicket;

  /// No description provided for @tasklistProgress.
  ///
  /// In en, this message translates to:
  /// **'Tasklist Progress'**
  String get tasklistProgress;

  /// No description provided for @tasksCompleted.
  ///
  /// In en, this message translates to:
  /// **'{completed} of {total} completed'**
  String tasksCompleted(int completed, int total);

  /// No description provided for @teamAnalytics.
  ///
  /// In en, this message translates to:
  /// **'Team Analytics'**
  String get teamAnalytics;

  /// No description provided for @trackPerformance.
  ///
  /// In en, this message translates to:
  /// **'Track performance and timesheets for all technicians'**
  String get trackPerformance;

  /// No description provided for @inProgress.
  ///
  /// In en, this message translates to:
  /// **'In Progress'**
  String get inProgress;

  /// No description provided for @ratingLabel.
  ///
  /// In en, this message translates to:
  /// **'Rating'**
  String get ratingLabel;

  /// No description provided for @jobsDone.
  ///
  /// In en, this message translates to:
  /// **'Jobs Done'**
  String get jobsDone;

  /// No description provided for @noJobsFound.
  ///
  /// In en, this message translates to:
  /// **'No jobs found matching your criteria.'**
  String get noJobsFound;

  /// No description provided for @performanceAndTimesheet.
  ///
  /// In en, this message translates to:
  /// **'Performance & Timesheet'**
  String get performanceAndTimesheet;

  /// No description provided for @failedToLoadAnalytics.
  ///
  /// In en, this message translates to:
  /// **'Failed to load analytics'**
  String get failedToLoadAnalytics;

  /// No description provided for @thisWeek.
  ///
  /// In en, this message translates to:
  /// **'This Week'**
  String get thisWeek;

  /// No description provided for @jobsCompleted.
  ///
  /// In en, this message translates to:
  /// **'Jobs Completed'**
  String get jobsCompleted;

  /// No description provided for @hoursWorked.
  ///
  /// In en, this message translates to:
  /// **'Hours Worked'**
  String get hoursWorked;

  /// No description provided for @completionRate.
  ///
  /// In en, this message translates to:
  /// **'Completion Rate'**
  String get completionRate;

  /// No description provided for @recentTimesheets.
  ///
  /// In en, this message translates to:
  /// **'Recent Timesheets'**
  String get recentTimesheets;

  /// No description provided for @viewTimelineMap.
  ///
  /// In en, this message translates to:
  /// **'View Timeline Map'**
  String get viewTimelineMap;

  /// No description provided for @selectServiceTicket.
  ///
  /// In en, this message translates to:
  /// **'Select Service Ticket'**
  String get selectServiceTicket;

  /// No description provided for @searchTickets.
  ///
  /// In en, this message translates to:
  /// **'Search tickets...'**
  String get searchTickets;

  /// No description provided for @allStatus.
  ///
  /// In en, this message translates to:
  /// **'All Status'**
  String get allStatus;

  /// No description provided for @filterOpen.
  ///
  /// In en, this message translates to:
  /// **'Open'**
  String get filterOpen;

  /// No description provided for @filterClosed.
  ///
  /// In en, this message translates to:
  /// **'Closed'**
  String get filterClosed;

  /// No description provided for @filterReopen.
  ///
  /// In en, this message translates to:
  /// **'Reopen'**
  String get filterReopen;

  /// No description provided for @filterFlagged.
  ///
  /// In en, this message translates to:
  /// **'Flagged'**
  String get filterFlagged;

  /// No description provided for @allPriority.
  ///
  /// In en, this message translates to:
  /// **'All Priority'**
  String get allPriority;

  /// No description provided for @noCustomer.
  ///
  /// In en, this message translates to:
  /// **'No Customer'**
  String get noCustomer;

  /// No description provided for @noTicketsFound.
  ///
  /// In en, this message translates to:
  /// **'No tickets found'**
  String get noTicketsFound;

  /// No description provided for @tryAdjustingFilters.
  ///
  /// In en, this message translates to:
  /// **'Try adjusting your filters'**
  String get tryAdjustingFilters;

  /// No description provided for @createNewJob.
  ///
  /// In en, this message translates to:
  /// **'Create New Job'**
  String get createNewJob;

  /// No description provided for @stepDetails.
  ///
  /// In en, this message translates to:
  /// **'Details'**
  String get stepDetails;

  /// No description provided for @stepSchedule.
  ///
  /// In en, this message translates to:
  /// **'Schedule'**
  String get stepSchedule;

  /// No description provided for @stepReview.
  ///
  /// In en, this message translates to:
  /// **'Review'**
  String get stepReview;

  /// No description provided for @jobDetailsTitle.
  ///
  /// In en, this message translates to:
  /// **'Job Details'**
  String get jobDetailsTitle;

  /// No description provided for @jobDetailsSub.
  ///
  /// In en, this message translates to:
  /// **'Provide the required information to configure the job.'**
  String get jobDetailsSub;

  /// No description provided for @linkedToTicket.
  ///
  /// In en, this message translates to:
  /// **'Linked to Ticket:'**
  String get linkedToTicket;

  /// No description provided for @selectOutlet.
  ///
  /// In en, this message translates to:
  /// **'Select Outlet'**
  String get selectOutlet;

  /// No description provided for @jobTypeLabel.
  ///
  /// In en, this message translates to:
  /// **'Job Type'**
  String get jobTypeLabel;

  /// No description provided for @jobDescription.
  ///
  /// In en, this message translates to:
  /// **'Job Description'**
  String get jobDescription;

  /// No description provided for @cancelButton.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancelButton;

  /// No description provided for @nextButton.
  ///
  /// In en, this message translates to:
  /// **'Next'**
  String get nextButton;

  /// No description provided for @backButton.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get backButton;

  /// No description provided for @dispatchJob.
  ///
  /// In en, this message translates to:
  /// **'Dispatch Job'**
  String get dispatchJob;

  /// No description provided for @scheduleTimes.
  ///
  /// In en, this message translates to:
  /// **'Schedule Times'**
  String get scheduleTimes;

  /// No description provided for @scheduleTimesSub.
  ///
  /// In en, this message translates to:
  /// **'Set the planned start and end time.'**
  String get scheduleTimesSub;

  /// No description provided for @startDate.
  ///
  /// In en, this message translates to:
  /// **'Start Date'**
  String get startDate;

  /// No description provided for @endDate.
  ///
  /// In en, this message translates to:
  /// **'End Date'**
  String get endDate;

  /// No description provided for @timeLabel.
  ///
  /// In en, this message translates to:
  /// **'Time'**
  String get timeLabel;

  /// No description provided for @executionTeam.
  ///
  /// In en, this message translates to:
  /// **'Execution Team'**
  String get executionTeam;

  /// No description provided for @executionTeamSub.
  ///
  /// In en, this message translates to:
  /// **'Choose who will perform the job.'**
  String get executionTeamSub;

  /// No description provided for @assignToExternalVendor.
  ///
  /// In en, this message translates to:
  /// **'Assign to External Vendor'**
  String get assignToExternalVendor;

  /// No description provided for @assignExternalSub.
  ///
  /// In en, this message translates to:
  /// **'Generates a QR code for contractors to scan and claim the job.'**
  String get assignExternalSub;

  /// No description provided for @assignTechnicianOptional.
  ///
  /// In en, this message translates to:
  /// **'Assign Technician (Optional)'**
  String get assignTechnicianOptional;

  /// No description provided for @reviewConfiguration.
  ///
  /// In en, this message translates to:
  /// **'Review Configuration'**
  String get reviewConfiguration;

  /// No description provided for @reviewConfigSub.
  ///
  /// In en, this message translates to:
  /// **'Ensure all details are correct before dispatching.'**
  String get reviewConfigSub;

  /// No description provided for @outletLabel.
  ///
  /// In en, this message translates to:
  /// **'Outlet'**
  String get outletLabel;

  /// No description provided for @workflowLabel.
  ///
  /// In en, this message translates to:
  /// **'Workflow'**
  String get workflowLabel;

  /// No description provided for @internalTechnician.
  ///
  /// In en, this message translates to:
  /// **'Internal Technician'**
  String get internalTechnician;

  /// No description provided for @externalVendorQR.
  ///
  /// In en, this message translates to:
  /// **'External Vendor QR'**
  String get externalVendorQR;

  /// No description provided for @skillMatch.
  ///
  /// In en, this message translates to:
  /// **'Skill Match'**
  String get skillMatch;

  /// No description provided for @priorityFieldLabel.
  ///
  /// In en, this message translates to:
  /// **'Priority'**
  String get priorityFieldLabel;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'hi', 'ur'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'hi':
      return AppLocalizationsHi();
    case 'ur':
      return AppLocalizationsUr();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
