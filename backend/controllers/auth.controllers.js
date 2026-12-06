import bcrypt from 'bcrypt';
import { findUserByEmail, createUser, findUserById } from '../models/users.model.js';
import {generateToken}  from '../utils/token.js';
import { findUserByGoogleId, createGoogleUser, linkGoogleId } from '../models/users.model.js';
import {
    isGoogleConfigured, createState, readState, buildGoogleLoginUrl, getGoogleProfile
} from '../services/google.services.js';

export async function register(req,res){
    try{
        const {full_name,email,password,phone,role}=req.body;
     
        if (typeof full_name !=='string' || typeof email !=='string' || typeof password !== 'string'){
            return res.status(400).json({error:'full_name,email and password are required'})
        }


        const cleanName=full_name.trim();
        const cleanEmail=email.trim().toLowerCase();


        if(cleanName === '' || !cleanEmail.includes('@')){
            return res.status(400).json({error:'Enter a valid name and email'});
        }


        if(password.length < 8){
            return res.status(400).json({error:'Password must be atleast 8 characters'});
        }
        

        const userRole =role || 'tenant';

        if (userRole !=='tenant' && userRole !=='landlord'){
            return res.status(400).json({error:'role must be a tenant or landlord'});

        }

        

        const existingUser=await findUserByEmail(cleanEmail);

        if(existingUser){
            return res.status(409).json({error:'An account with this email already exists'})
        }
         

        const hashedPassword=await bcrypt.hash(password,10);


        const user = await createUser(cleanName, cleanEmail, phone || null, hashedPassword, userRole);

        const token = generateToken(user);

        res.status(201).json({ user, token });
        


    }catch(error){
        console.error('Error registering user',error.message);
        res.status(500).json({error:'Could not reegister user'});
    }
}






export async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const cleanEmail = email.trim().toLowerCase();
        const user = await findUserByEmail(cleanEmail);

        if (!user || !user.password_hash) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const passwordMatches = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatches) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = generateToken(user);

        const { password_hash, ...safeUser } = user;

        res.json({ user: safeUser, token });
    } catch (error) {
        console.log('Error logging in:', error.message);
        res.status(500).json({ error: 'Could not log in' });
    }
}





export async function getMe(req, res) {
    try {
        const user = await findUserById(req.user.id);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user });
    } catch (error) {
        console.log('Error fetching current user:', error.message);
        res.status(500).json({ error: 'Could not fetch user' });
    }
}



export async function googleStart(req, res) {
    if (!isGoogleConfigured()) {
        return res.status(503).json({ error: 'Google login is not set up yet' });
    }

    const role = req.query.role === 'landlord' ? 'landlord' : 'tenant';

    res.redirect(buildGoogleLoginUrl(createState(role)));
}

export async function googleCallback(req, res) {
    try {
        if (!isGoogleConfigured()) {
            return res.status(503).json({ error: 'Google login is not set up yet' });
        }

        const { code, state, error } = req.query;

        if (error) {
            return res.status(400).json({ error: 'Google sign-in was cancelled' });
        }

        const stateData = typeof state === 'string' ? readState(state) : null;

        if (!stateData || typeof code !== 'string') {
            return res.status(400).json({ error: 'Invalid or expired sign-in request, please try again' });
        }

        const profile = await getGoogleProfile(code);

        if (!profile.email || !profile.email_verified) {
            return res.status(403).json({ error: 'Your Google email is not verified' });
        }

        const email = profile.email.toLowerCase();

        let user = await findUserByGoogleId(profile.sub);

        if (!user) {
            const existing = await findUserByEmail(email);

            if (existing) {
                user = await linkGoogleId(existing.id, profile.sub);
            } else {
                user = await createGoogleUser(profile.name || email, email, profile.sub, stateData.role);
            }
        }

        const token = generateToken(user);

        if (process.env.FRONTEND_URL) {
            return res.redirect(`${process.env.FRONTEND_URL}/auth-callback.html#token=${token}`);
        }

        res.json({ user, token });
    } catch (error) {
console.log('Error with Google login:', error.message, error.cause);
        res.status(500).json({ error: 'Could not sign in with Google' });
    }
}