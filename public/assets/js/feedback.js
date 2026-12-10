// Feedback page: category picker and AJAX submit.
(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        var typeButtons = document.querySelectorAll('.feedback-page-type');
        var typeInput = document.getElementById('feedbackType');
        var typeHint = document.getElementById('feedbackTypeHint');
        var form = document.getElementById('feedbackForm');

        typeButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                typeButtons.forEach(function (b) {
                    b.classList.remove('is-selected');
                    b.setAttribute('aria-checked', 'false');
                });
                btn.classList.add('is-selected');
                btn.setAttribute('aria-checked', 'true');
                typeInput.value = btn.getAttribute('data-type') || '';
                if (typeHint) {
                    typeHint.textContent = 'Selected: ' + btn.querySelector('.feedback-page-type-title').textContent;
                }
            });
        });

        if (form) {
            form.addEventListener('submit', function (event) {
                event.preventDefault();
                submitFeedback();
            });
        }
    });

    function submitFeedback() {
        var form = document.getElementById('feedbackForm');
        var submitBtn = document.getElementById('submitBtn');
        var submitText = document.getElementById('submitText');
        var submitIcon = document.getElementById('submitIcon');
        var submitLoader = document.getElementById('submitLoader');

        if (!validateForm()) {
            showMessage('error', 'Please fill in all required fields and complete the captcha.');
            return;
        }

        submitBtn.disabled = true;
        submitText.hidden = true;
        if (submitIcon) submitIcon.hidden = true;
        submitLoader.hidden = false;

        var formData = window.jQuery ? window.jQuery(form).serialize() : new URLSearchParams(new FormData(form)).toString();

        window.jQuery.ajax({
            url: '/api/v1/submit-feedback',
            method: 'POST',
            data: formData,
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
            },
            success: function (response) {
                if (typeof safeGtag === 'function') {
                    safeGtag('event', 'feedback_submitted', {
                        event_category: 'Feedback',
                        event_label: 'Feedback Form',
                        value: 1
                    });
                }

                submitBtn.disabled = false;
                submitText.hidden = false;
                if (submitIcon) submitIcon.hidden = false;
                submitLoader.hidden = true;

                showMessage('success', response.message || 'Thank you for your feedback!');
                if (typeof showToast === 'function') {
                    showToast('success', 'Sent', response.message || 'Thank you for your feedback!');
                }

                form.reset();
                var emailField = document.getElementById('email');
                if (emailField && emailField.defaultValue) {
                    emailField.value = emailField.defaultValue;
                }
                document.querySelectorAll('.feedback-page-type').forEach(function (btn) {
                    btn.classList.remove('is-selected');
                    btn.setAttribute('aria-checked', 'false');
                });
                document.getElementById('feedbackType').value = '';
                var hint = document.getElementById('feedbackTypeHint');
                if (hint) hint.textContent = 'Select a category to continue';

                if (typeof grecaptcha !== 'undefined') {
                    grecaptcha.reset();
                }
            },
            error: function (xhr) {
                submitBtn.disabled = false;
                submitText.hidden = false;
                if (submitIcon) submitIcon.hidden = false;
                submitLoader.hidden = true;

                if (typeof grecaptcha !== 'undefined') {
                    grecaptcha.reset();
                }

                var errorMsg = (xhr.responseJSON && xhr.responseJSON.message)
                    ? xhr.responseJSON.message
                    : 'Something went wrong. Please try again.';
                showMessage('error', errorMsg);
                if (typeof showToast === 'function') {
                    showToast('error', 'Error', errorMsg);
                }
            }
        });
    }

    function validateForm() {
        var email = document.getElementById('email').value.trim();
        var subject = document.getElementById('subject').value.trim();
        var message = document.getElementById('message').value.trim();
        var type = document.getElementById('feedbackType').value;
        var captchaOk = typeof grecaptcha !== 'undefined'
            && grecaptcha.getResponse().length > 0;

        return email && subject && message && type && captchaOk;
    }

    function showMessage(type, message) {
        var successMsg = document.getElementById('successMessage');
        var errorMsg = document.getElementById('errorMessage');
        var successText = document.getElementById('successMessageText');
        var errorText = document.getElementById('errorMessageText');

        successMsg.hidden = true;
        errorMsg.hidden = true;

        if (type === 'success') {
            successText.textContent = message;
            successMsg.hidden = false;
            successMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            errorText.textContent = message;
            errorMsg.hidden = false;
        }

        window.setTimeout(function () {
            successMsg.hidden = true;
            errorMsg.hidden = true;
        }, 6000);
    }
})();
