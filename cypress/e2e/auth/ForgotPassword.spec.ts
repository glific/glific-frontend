describe('Forgot password page', () => {
  beforeEach(function () {
    cy.visit('/resetpassword-phone');
  });

  it('Load the forgot password page', () => {
    cy.get('h4').should('contain', 'Reset your password');
  });

  it('Check validations', () => {
    cy.get('[data-testid="SubmitButton"]').click();
    cy.get('p').should('contain', 'Input required');
  });

  // The backend refuses this request without a reCAPTCHA token, and the e2e build has no real
  // site key to get one, so the backend's reply is stubbed.
  it('Successful otp send', () => {
    cy.intercept('POST', '**/api/v1/registration/send-otp', {
      statusCode: 200,
      body: { data: { message: 'OTP sent successfully' } },
    }).as('sendOtp');

    cy.env(['phone']).then(({ phone }) => {
      cy.get('input[type=tel]').type(phone);
      cy.get('[data-testid="SubmitButton"]').click();
      cy.wait('@sendOtp').its('request.body.user').should('include', { registration: 'false' });
      cy.contains('Please confirm the OTP received at your WhatsApp number.');
    });
  });
});
