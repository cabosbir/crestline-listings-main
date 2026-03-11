import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      name,
      email,
      phone,
      message,
      propertyInterest,
      agentName,
      agentEmail,
      agentId,
      agent,
      source,
      timestamp
    } = req.body;

    // Validate required fields
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields (name, email, and message are required)'
      });
    }

    // Validate email configuration
    if (!process.env.OFFICE_APP_PASSWORD) {
      console.error('OFFICE_APP_PASSWORD not configured');
      return res.status(500).json({
        success: false,
        error: 'Email service not configured. Please contact us directly at cabosbir@gmail.com'
      });
    }

    // Create nodemailer transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.OFFICE_EMAIL || 'cabosbir@gmail.com',
        pass: process.env.OFFICE_APP_PASSWORD
      }
    });

    // Get current date/time
    const submissionDate = new Date().toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'short'
    });

    // Determine email recipients
    const officeEmail = process.env.OFFICE_EMAIL || 'cabosbir@gmail.com';
    let emailRecipients = [officeEmail];

    // Add agent email if provided
    if (agentEmail && agentEmail !== officeEmail) {
      emailRecipients.push(agentEmail);
    }

    // Prepare email HTML for business
    const businessEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h2 style="color: white; margin: 0; font-size: 28px;">🏡 New Agent Lead</h2>
          <p style="color: #bfdbfe; margin: 10px 0 0 0;">BAJA INTERNATIONAL REALTY</p>
          ${agentName ? `<p style="color: #fbbf24; margin: 10px 0 0 0; font-weight: bold;">⭐ For: ${agentName}</p>` : ''}
        </div>
        
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb;">
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1f2937;">👤 Client Information:</h3>
            <p style="margin: 8px 0;"><strong>Name:</strong> ${name}</p>
            <p style="margin: 8px 0;"><strong>Email:</strong> <a href="mailto:${email}" style="color: #2563eb;">${email}</a></p>
            <p style="margin: 8px 0;"><strong>Phone:</strong> ${phone ? `<a href="tel:${phone}" style="color: #2563eb;">${phone}</a>` : 'Not provided'}</p>
            <p style="margin: 8px 0;"><strong>Submission Date:</strong> ${submissionDate}</p>
            ${propertyInterest ? `<p style="margin: 8px 0;"><strong>Property Interest:</strong> ${propertyInterest}</p>` : ''}
          </div>
          
          ${agentName ? `
          <div style="background: #dbeafe; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1f2937;">🏠 Lead Source:</h3>
            <p style="margin: 8px 0;"><strong>Agent:</strong> <span style="color: #ea580c; font-weight: bold;">${agentName}</span></p>
            <p style="margin: 8px 0;"><strong>Source:</strong> ${source || 'Agent Landing Page'}</p>
            ${agent ? `<p style="margin: 8px 0;"><strong>Agent ID:</strong> ${agent}</p>` : ''}
          </div>
          ` : ''}
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1f2937;">📝 Client Message:</h3>
            <p style="white-space: pre-wrap; line-height: 1.6; color: #374151;">${message}</p>
          </div>
          
          <div style="background: #fef2f2; padding: 20px; border-radius: 8px; border-left: 4px solid #ef4444;">
            <p style="margin: 0; font-weight: bold; color: #991b1b;">⚠️ Action Required:</p>
            <p style="margin: 10px 0 0 0; color: #7f1d1d;">${agentName ? `${agentName}, please` : 'Please'} contact this client within 24 hours.</p>
            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #fecaca;">
              <p style="margin: 5px 0;">📞 <a href="tel:${phone}" style="color: #dc2626;">${phone || 'No phone provided'}</a></p>
              <p style="margin: 5px 0;">📧 <a href="mailto:${email}" style="color: #dc2626;">Reply to client</a></p>
            </div>
          </div>
        </div>
        
        <div style="background: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb; border-top: none;">
          <p style="margin: 0; color: #6b7280; font-size: 12px;">
            BAJA INTERNATIONAL REALTY | Blvd. Marina, Cabo San Lucas, BCS, Mexico
          </p>
        </div>
      </div>
    `;

    // Send email to business (and agent if selected)
    const mailOptions = {
      from: process.env.OFFICE_EMAIL || 'cabosbir@gmail.com',
      to: emailRecipients.join(', '),
      subject: `🏡 New Lead${agentName ? ` for ${agentName}` : ''} - ${name}`,
      html: businessEmailHtml,
      replyTo: email
    };

    await transporter.sendMail(mailOptions);

    // Send confirmation email to client
    const clientEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
          <h2 style="color: white; margin: 0; font-size: 28px;">Thank You for Your Inquiry!</h2>
          <p style="color: #bfdbfe; margin: 10px 0 0 0;">BAJA INTERNATIONAL REALTY</p>
        </div>
        
        <div style="background: #ffffff; padding: 30px;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">Dear ${name},</p>
          
          <p style="font-size: 16px; color: #374151; line-height: 1.6;">
            Thank you for contacting ${agentName || 'us'}! We've received your inquiry and appreciate your interest in Cabo San Lucas real estate. ${agentName ? `<strong>${agentName}</strong> will` : 'We will'} get back to you within 24 hours.
          </p>
          
          <div style="background: #dbeafe; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #2563eb;">
            <h3 style="margin-top: 0; color: #1e40af; font-size: 18px;">What Happens Next?</h3>
            <p style="margin: 10px 0; color: #374151;">✅ We'll review your request carefully</p>
            <p style="margin: 10px 0; color: #374151;">📞 ${agentName ? `${agentName} will` : 'Our team will'} contact you within 24 hours</p>
            <p style="margin: 10px 0; color: #374151;">🏡 We'll discuss your property needs and answer questions</p>
            <p style="margin: 10px 0; color: #374151;">📅 Schedule a consultation at your convenience</p>
          </div>
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <h3 style="margin-top: 0; color: #1f2937; font-size: 18px;">Need Immediate Assistance?</h3>
            <p style="margin: 8px 0; color: #374151;">📱 <strong>Office:</strong> <a href="tel:+526241435555" style="color: #2563eb;">+52 624 143 5555</a></p>
            <p style="margin: 8px 0; color: #374151;">📧 <strong>Email:</strong> <a href="mailto:cabosbir@gmail.com" style="color: #2563eb;">cabosbir@gmail.com</a></p>
            ${agentEmail ? `<p style="margin: 8px 0; color: #374151;">👤 <strong>${agentName}:</strong> <a href="mailto:${agentEmail}" style="color: #2563eb;">${agentEmail}</a></p>` : ''}
          </div>
          
          <p style="font-size: 16px; color: #374151; margin-top: 30px;">
            We look forward to helping you find your perfect property in Cabo San Lucas!
          </p>
          
          <p style="font-size: 16px; color: #374151;">
            Best regards,<br>
            <strong style="color: #1e40af;">${agentName ? agentName + ' & ' : ''}The Baja International Realty Team</strong>
          </p>
        </div>
        
        <div style="background: #1f2937; padding: 25px; text-align: center; border-radius: 0 0 8px 8px;">
          <p style="margin: 5px 0; color: white; font-size: 14px; font-weight: bold;">Your Trusted Luxury Real Estate Partner</p>
          <p style="margin: 5px 0; color: #9ca3af; font-size: 12px;">Blvd. Marina, Cabo San Lucas, BCS, Mexico</p>
        </div>
      </div>
    `;

    const clientMailOptions = {
      from: process.env.OFFICE_EMAIL || 'cabosbir@gmail.com',
      to: email,
      subject: `Thank You for Contacting ${agentName || 'Baja International Realty'}`,
      html: clientEmailHtml
    };

    await transporter.sendMail(clientMailOptions);

    console.log('✅ Agent inquiry emails sent successfully');

    return res.status(200).json({
      success: true,
      message: agentName
        ? `Thank you! ${agentName} will contact you within 24 hours.`
        : 'Thank you! We\'ll contact you within 24 hours.'
    });

  } catch (error) {
    console.error('❌ Email sending failed:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to send inquiry. Please try calling us directly at +52 624 143 5555',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}