@extends('layouts.app')

@section('title', 'Feedback & Support - AirToShare | Contact Us')
@section('breadcrumb_label', 'Feedback')
@section('description',
    'Send feedback, report bugs, or request features for AirToShare. Our support team is here to
    help improve your file sharing experience.')
@section('keywords', 'AirToShare feedback, contact support, bug report, feature request, file sharing help')

@section('schema')
    <script type="application/ld+json">
{
  "@@context": "https://schema.org",
  "@@type": "ContactPage",
  "name": "AirToShare Feedback & Support",
  "description": "Contact AirToShare support team for feedback, bug reports, and feature requests",
  "url": "{{ url('/feedback') }}",
  "mainEntity": {
    "@@type": "Organization",
    "name": "AirToShare",
    "contactPoint": {
      "@@type": "ContactPoint",
      "contactType": "Customer Support",
      "availableLanguage": "English"
    }
  }
}
</script>
@endsection

@section('content')

<div class="feedback-page">

    <header class="feedback-page-hero">
        <span class="feedback-page-badge"><i class="fas fa-comment-dots" aria-hidden="true"></i> Contact us</span>
        <h1 class="feedback-page-title">Share your feedback</h1>
        <p class="feedback-page-lead">
            Report a bug, suggest a feature, or tell us what we can improve.
            Every message helps make AirToShare better.
        </p>
    </header>

    <div class="feedback-page-card">
        <div class="feedback-page-alert feedback-page-alert--success" id="successMessage" role="status" aria-live="polite" hidden>
            <i class="fas fa-check-circle" aria-hidden="true"></i>
            <span id="successMessageText">Thank you for your feedback! We appreciate your input and will review it carefully.</span>
        </div>

        <div class="feedback-page-alert feedback-page-alert--error" id="errorMessage" role="alert" aria-live="assertive" hidden>
            <i class="fas fa-exclamation-circle" aria-hidden="true"></i>
            <span id="errorMessageText">Please fill in all required fields before submitting.</span>
        </div>

        <form id="feedbackForm" class="feedback-page-form" novalidate>
            <div class="feedback-page-field">
                <span class="form-label" id="feedbackTypeLabel">What type of feedback do you have?</span>
                <div class="feedback-page-types" role="radiogroup" aria-labelledby="feedbackTypeLabel">
                    <button type="button" class="feedback-page-type" data-type="bug" role="radio" aria-checked="false">
                        <span class="feedback-page-type-icon"><i class="fas fa-bug" aria-hidden="true"></i></span>
                        <span class="feedback-page-type-title">Bug report</span>
                        <span class="feedback-page-type-desc">Something isn't working</span>
                    </button>
                    <button type="button" class="feedback-page-type" data-type="feature" role="radio" aria-checked="false">
                        <span class="feedback-page-type-icon"><i class="fas fa-lightbulb" aria-hidden="true"></i></span>
                        <span class="feedback-page-type-title">Feature request</span>
                        <span class="feedback-page-type-desc">Suggest something new</span>
                    </button>
                    <button type="button" class="feedback-page-type" data-type="improvement" role="radio" aria-checked="false">
                        <span class="feedback-page-type-icon"><i class="fas fa-chart-line" aria-hidden="true"></i></span>
                        <span class="feedback-page-type-title">Improvement</span>
                        <span class="feedback-page-type-desc">Make existing features better</span>
                    </button>
                    <button type="button" class="feedback-page-type" data-type="general" role="radio" aria-checked="false">
                        <span class="feedback-page-type-icon"><i class="fas fa-comment" aria-hidden="true"></i></span>
                        <span class="feedback-page-type-title">General</span>
                        <span class="feedback-page-type-desc">Other feedback</span>
                    </button>
                </div>
                <input type="hidden" id="feedbackType" name="type" value="">
                <p class="feedback-page-hint" id="feedbackTypeHint">Select a category to continue</p>
            </div>

            <div class="feedback-page-field">
                <label for="email" class="form-label">
                    Email address <span class="feedback-page-required" aria-hidden="true">*</span>
                </label>
                <input type="email" id="email" name="email" class="form-input feedback-page-input"
                    placeholder="you@example.com"
                    value="{{ auth('account')->check() ? auth('account')->user()->email : '' }}"
                    autocomplete="email" required>
            </div>

            <div class="feedback-page-field">
                <label for="subject" class="form-label">
                    Subject <span class="feedback-page-required" aria-hidden="true">*</span>
                </label>
                <input type="text" id="subject" name="subject" class="form-input feedback-page-input"
                    placeholder="Brief summary of your feedback" maxlength="200" required>
            </div>

            <div class="feedback-page-field">
                <label for="message" class="form-label">
                    Message <span class="feedback-page-required" aria-hidden="true">*</span>
                </label>
                <textarea id="message" name="message" class="form-textarea feedback-page-textarea"
                    placeholder="Tell us more. For bugs, include steps to reproduce, browser/device, and what you expected to happen."
                    rows="6" required></textarea>
            </div>

            <div class="feedback-page-field feedback-page-captcha">
                <div class="g-recaptcha" data-sitekey="{{ config('app.recpatcha.RECAPTCHA_SITE_KEY') }}"></div>
                @if ($errors->has('g-recaptcha-response'))
                    <p class="feedback-page-field-error">{{ $errors->first('g-recaptcha-response') }}</p>
                @endif
            </div>

            <button type="submit" class="modern-btn feedback-page-submit" id="submitBtn">
                <i class="fas fa-paper-plane" id="submitIcon" aria-hidden="true"></i>
                <span id="submitText">Send feedback</span>
                <span class="loading-spinner feedback-page-spinner" id="submitLoader" hidden aria-hidden="true"></span>
            </button>
        </form>
    </div>

    <section class="feedback-page-aside" aria-labelledby="feedback-tips-heading">
        <h2 class="feedback-page-aside-heading" id="feedback-tips-heading">
            <i class="fas fa-list-check" aria-hidden="true"></i>
            What makes feedback easy to act on
        </h2>
        <ul class="feedback-page-tips">
            <li><strong>Bug reports:</strong> list the steps that lead to the problem, what you expected to happen and what happened instead. A bug we can reproduce is a bug we can fix.</li>
            <li><strong>Your setup:</strong> name the devices, operating systems and browsers on both ends of the transfer, for example "Android 15 Chrome to Windows 11 Edge", and whether both were on the same Wi-Fi network.</li>
            <li><strong>Files and sizes:</strong> say what kind of file you were sending and roughly how large it was. Upload problems often depend on file size or type.</li>
            <li><strong>Feature requests:</strong> describe the task you are trying to get done, not only the button you want. Knowing the goal helps us find the simplest way to support it.</li>
            <li><strong>Privacy:</strong> never include passwords, share links to private files or other sensitive data in your message.</li>
        </ul>
    </section>

    <section class="feedback-page-aside" aria-labelledby="feedback-aside-heading">
        <h2 class="feedback-page-aside-heading" id="feedback-aside-heading">
            <i class="fas fa-life-ring" aria-hidden="true"></i>
            Other ways to reach us
        </h2>
        <div class="feedback-page-channels">
            <a href="mailto:bilalmalik531996@gmail.com" class="feedback-page-channel">
                <span class="feedback-page-channel-icon"><i class="fas fa-envelope" aria-hidden="true"></i></span>
                <span class="feedback-page-channel-label">bilalmalik531996@gmail.com</span>
            </a>
            <a href="https://web.facebook.com/airtoshare/" target="_blank" rel="noopener noreferrer" class="feedback-page-channel">
                <span class="feedback-page-channel-icon"><i class="fab fa-facebook-f" aria-hidden="true"></i></span>
                <span class="feedback-page-channel-label">Facebook</span>
            </a>
            <a href="https://x.com/airtoshare" target="_blank" rel="noopener noreferrer" class="feedback-page-channel">
                <span class="feedback-page-channel-icon"><i class="fab fa-twitter" aria-hidden="true"></i></span>
                <span class="feedback-page-channel-label">@AirToShare</span>
            </a>
        </div>
    </section>

    <div class="feedback-page-footer-note">
        <p>Looking for quick answers? Check the <a href="{{ url('/faq') }}">FAQ</a> first — many common questions are already covered there.</p>
    </div>

</div>

<script src="https://www.google.com/recaptcha/api.js" async defer></script>

<script src="{{ \App\Support\Asset::url('assets/js/feedback.min.js') }}" defer></script>

@endsection
