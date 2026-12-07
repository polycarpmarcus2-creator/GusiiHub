--
-- PostgreSQL database dump
--

\restrict YEFrC18rZf90bZJPfVoCaIEnL75Dr7LsfPMVyS3ycuQgGhD88weVYSMzT2m9ILi

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: ads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ads (
    id integer NOT NULL,
    business_name character varying(150) NOT NULL,
    image_url character varying(500) NOT NULL,
    link_url character varying(500),
    placement character varying(30) DEFAULT 'home'::character varying NOT NULL,
    start_date date DEFAULT CURRENT_DATE NOT NULL,
    end_date date,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: ads_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ads_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ads_id_seq OWNED BY public.ads.id;


--
-- Name: amenities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.amenities (
    id integer NOT NULL,
    name character varying(50) NOT NULL
);


--
-- Name: amenities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.amenities_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: amenities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.amenities_id_seq OWNED BY public.amenities.id;


--
-- Name: listing_amenities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_amenities (
    listing_id integer NOT NULL,
    amenity_id integer NOT NULL
);


--
-- Name: photos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.photos (
    id integer CONSTRAINT listing_photos_id_not_null NOT NULL,
    listing_id integer,
    image_url character varying(500) CONSTRAINT listing_photos_image_url_not_null NOT NULL,
    photo_type character varying(20) DEFAULT 'interior'::character varying CONSTRAINT listing_photos_photo_type_not_null NOT NULL,
    created_at timestamp without time zone DEFAULT now() CONSTRAINT listing_photos_created_at_not_null NOT NULL,
    property_id integer,
    storage_id character varying(255),
    listing_type_id integer,
    CONSTRAINT listing_photos_type_check CHECK (((photo_type)::text = ANY ((ARRAY['interior'::character varying, 'exterior'::character varying])::text[]))),
    CONSTRAINT photos_owner_check CHECK (((listing_id IS NOT NULL) OR (property_id IS NOT NULL)))
);


--
-- Name: listing_photos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.listing_photos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: listing_photos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.listing_photos_id_seq OWNED BY public.photos.id;


--
-- Name: listing_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_types (
    id integer NOT NULL,
    name character varying(50) NOT NULL,
    category character varying(20) NOT NULL,
    CONSTRAINT listing_types_category_check CHECK (((category)::text = ANY ((ARRAY['residential'::character varying, 'commercial'::character varying])::text[])))
);


--
-- Name: listing_types_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.listing_types_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: listing_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.listing_types_id_seq OWNED BY public.listing_types.id;


--
-- Name: listings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listings (
    id integer NOT NULL,
    property_id integer NOT NULL,
    listing_type_id integer NOT NULL,
    title character varying(150) NOT NULL,
    description text,
    rent_amount numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'vacant'::character varying NOT NULL,
    water_included boolean DEFAULT false NOT NULL,
    water_cost numeric(10,2),
    electricity_included boolean DEFAULT false NOT NULL,
    electricity_cost numeric(10,2),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT listings_rent_check CHECK ((rent_amount >= (0)::numeric)),
    CONSTRAINT listings_status_check CHECK (((status)::text = ANY ((ARRAY['vacant'::character varying, 'occupied'::character varying])::text[])))
);


--
-- Name: listings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.listings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: listings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.listings_id_seq OWNED BY public.listings.id;


--
-- Name: mission_inquiries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mission_inquiries (
    id bigint NOT NULL,
    lead_id bigint NOT NULL,
    tenant_name text NOT NULL,
    tenant_phone text NOT NULL,
    message text,
    status text DEFAULT 'new'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT mission_inquiries_status_check CHECK ((status = ANY (ARRAY['new'::text, 'contacted'::text, 'closed'::text])))
);


--
-- Name: mission_inquiries_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mission_inquiries_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mission_inquiries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mission_inquiries_id_seq OWNED BY public.mission_inquiries.id;


--
-- Name: mission_leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mission_leads (
    id bigint NOT NULL,
    title text NOT NULL,
    house_type text NOT NULL,
    area text NOT NULL,
    rent_amount numeric(12,2) NOT NULL,
    description text,
    image_urls jsonb DEFAULT '[]'::jsonb NOT NULL,
    source_platform text DEFAULT 'manual'::text NOT NULL,
    source_url text,
    poster_name text,
    poster_contact text NOT NULL,
    verification_status text DEFAULT 'pending'::text NOT NULL,
    availability_status text DEFAULT 'unknown'::text NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    admin_notes text,
    created_by bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT mission_leads_availability_status_check CHECK ((availability_status = ANY (ARRAY['vacant'::text, 'occupied'::text, 'unknown'::text]))),
    CONSTRAINT mission_leads_rent_amount_check CHECK ((rent_amount >= (0)::numeric)),
    CONSTRAINT mission_leads_verification_status_check CHECK ((verification_status = ANY (ARRAY['pending'::text, 'verified'::text, 'rejected'::text])))
);


--
-- Name: mission_leads_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mission_leads_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mission_leads_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mission_leads_id_seq OWNED BY public.mission_leads.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id integer NOT NULL,
    title character varying(150) NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: properties; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.properties (
    id integer NOT NULL,
    owner_id integer NOT NULL,
    name character varying(150) NOT NULL,
    description text,
    area character varying(100),
    latitude numeric(9,6) NOT NULL,
    longitude numeric(9,6) NOT NULL,
    caretaker_name character varying(100),
    caretaker_phone character varying(20),
    is_verified boolean DEFAULT false NOT NULL,
    verified_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT properties_latitude_check CHECK (((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric))),
    CONSTRAINT properties_longitude_check CHECK (((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric)))
);


--
-- Name: properties_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.properties_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: properties_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.properties_id_seq OWNED BY public.properties.id;


--
-- Name: reference_points; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reference_points (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    latitude numeric(9,6) NOT NULL,
    longitude numeric(9,6) NOT NULL
);


--
-- Name: reference_points_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reference_points_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reference_points_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reference_points_id_seq OWNED BY public.reference_points.id;


--
-- Name: registration_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registration_payments (
    id integer NOT NULL,
    property_id integer NOT NULL,
    amount numeric(10,2) DEFAULT 0 NOT NULL,
    method character varying(20),
    is_free boolean NOT NULL,
    recorded_by integer NOT NULL,
    paid_on timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT registration_method_check CHECK ((((method)::text = ANY ((ARRAY['cash'::character varying, 'mpesa'::character varying])::text[])) OR (method IS NULL)))
);


--
-- Name: registration_payments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.registration_payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registration_payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.registration_payments_id_seq OWNED BY public.registration_payments.id;


--
-- Name: reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reports (
    id integer NOT NULL,
    reporter_id integer NOT NULL,
    listing_id integer,
    property_id integer,
    reason character varying(100) NOT NULL,
    details text,
    status character varying(20) DEFAULT 'open'::character varying NOT NULL,
    admin_note text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT reports_status_check CHECK (((status)::text = ANY ((ARRAY['open'::character varying, 'resolved'::character varying, 'dismissed'::character varying])::text[]))),
    CONSTRAINT reports_target_check CHECK (((listing_id IS NOT NULL) OR (property_id IS NOT NULL)))
);


--
-- Name: reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reports_id_seq OWNED BY public.reports.id;


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviews (
    id integer NOT NULL,
    user_id integer NOT NULL,
    property_id integer NOT NULL,
    rating integer NOT NULL,
    comment text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reviews_id_seq OWNED BY public.reviews.id;


--
-- Name: saved_listings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saved_listings (
    user_id integer NOT NULL,
    listing_id integer NOT NULL,
    saved_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: user_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_preferences (
    user_id integer NOT NULL,
    max_rent numeric(10,2),
    preferred_type_id integer,
    reference_point_id integer,
    max_distance_km numeric(6,2),
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    full_name character varying(100) NOT NULL,
    email character varying(150) NOT NULL,
    phone character varying(20),
    password_hash character varying(255),
    google_id character varying(100),
    role character varying(20) DEFAULT 'tenant'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_login_method_check CHECK (((password_hash IS NOT NULL) OR (google_id IS NOT NULL))),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['tenant'::character varying, 'landlord'::character varying, 'caretaker'::character varying, 'admin'::character varying])::text[])))
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: verification_visits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification_visits (
    id integer NOT NULL,
    property_id integer NOT NULL,
    visited_by integer NOT NULL,
    visit_date date DEFAULT CURRENT_DATE NOT NULL,
    gps_matches boolean NOT NULL,
    result character varying(20) NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT verification_visits_result_check CHECK (((result)::text = ANY ((ARRAY['confirmed'::character varying, 'rejected'::character varying])::text[])))
);


--
-- Name: verification_visits_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.verification_visits_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: verification_visits_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.verification_visits_id_seq OWNED BY public.verification_visits.id;


--
-- Name: ads id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ads ALTER COLUMN id SET DEFAULT nextval('public.ads_id_seq'::regclass);


--
-- Name: amenities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenities ALTER COLUMN id SET DEFAULT nextval('public.amenities_id_seq'::regclass);


--
-- Name: listing_types id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_types ALTER COLUMN id SET DEFAULT nextval('public.listing_types_id_seq'::regclass);


--
-- Name: listings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings ALTER COLUMN id SET DEFAULT nextval('public.listings_id_seq'::regclass);


--
-- Name: mission_inquiries id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_inquiries ALTER COLUMN id SET DEFAULT nextval('public.mission_inquiries_id_seq'::regclass);


--
-- Name: mission_leads id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_leads ALTER COLUMN id SET DEFAULT nextval('public.mission_leads_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: photos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.photos ALTER COLUMN id SET DEFAULT nextval('public.listing_photos_id_seq'::regclass);


--
-- Name: properties id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties ALTER COLUMN id SET DEFAULT nextval('public.properties_id_seq'::regclass);


--
-- Name: reference_points id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reference_points ALTER COLUMN id SET DEFAULT nextval('public.reference_points_id_seq'::regclass);


--
-- Name: registration_payments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_payments ALTER COLUMN id SET DEFAULT nextval('public.registration_payments_id_seq'::regclass);


--
-- Name: reports id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports ALTER COLUMN id SET DEFAULT nextval('public.reports_id_seq'::regclass);


--
-- Name: reviews id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews ALTER COLUMN id SET DEFAULT nextval('public.reviews_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: verification_visits id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_visits ALTER COLUMN id SET DEFAULT nextval('public.verification_visits_id_seq'::regclass);


--
-- Name: ads ads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ads
    ADD CONSTRAINT ads_pkey PRIMARY KEY (id);


--
-- Name: amenities amenities_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenities
    ADD CONSTRAINT amenities_name_key UNIQUE (name);


--
-- Name: amenities amenities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.amenities
    ADD CONSTRAINT amenities_pkey PRIMARY KEY (id);


--
-- Name: listing_amenities listing_amenities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_amenities
    ADD CONSTRAINT listing_amenities_pkey PRIMARY KEY (listing_id, amenity_id);


--
-- Name: photos listing_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT listing_photos_pkey PRIMARY KEY (id);


--
-- Name: listing_types listing_types_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_types
    ADD CONSTRAINT listing_types_name_key UNIQUE (name);


--
-- Name: listing_types listing_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_types
    ADD CONSTRAINT listing_types_pkey PRIMARY KEY (id);


--
-- Name: listings listings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_pkey PRIMARY KEY (id);


--
-- Name: mission_inquiries mission_inquiries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_inquiries
    ADD CONSTRAINT mission_inquiries_pkey PRIMARY KEY (id);


--
-- Name: mission_leads mission_leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_leads
    ADD CONSTRAINT mission_leads_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: properties properties_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties
    ADD CONSTRAINT properties_pkey PRIMARY KEY (id);


--
-- Name: reference_points reference_points_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reference_points
    ADD CONSTRAINT reference_points_name_key UNIQUE (name);


--
-- Name: reference_points reference_points_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reference_points
    ADD CONSTRAINT reference_points_pkey PRIMARY KEY (id);


--
-- Name: registration_payments registration_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_payments
    ADD CONSTRAINT registration_payments_pkey PRIMARY KEY (id);


--
-- Name: registration_payments registration_payments_property_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_payments
    ADD CONSTRAINT registration_payments_property_id_key UNIQUE (property_id);


--
-- Name: reports reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_one_per_user_check; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_one_per_user_check UNIQUE (user_id, property_id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: saved_listings saved_listings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_listings
    ADD CONSTRAINT saved_listings_pkey PRIMARY KEY (user_id, listing_id);


--
-- Name: user_preferences user_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_pkey PRIMARY KEY (user_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_google_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_google_id_key UNIQUE (google_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification_visits verification_visits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_visits
    ADD CONSTRAINT verification_visits_pkey PRIMARY KEY (id);


--
-- Name: idx_listings_property_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_property_id ON public.listings USING btree (property_id);


--
-- Name: idx_listings_rent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_rent ON public.listings USING btree (rent_amount);


--
-- Name: idx_listings_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_status ON public.listings USING btree (status);


--
-- Name: idx_listings_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listings_type ON public.listings USING btree (listing_type_id);


--
-- Name: idx_notifications_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user ON public.notifications USING btree (user_id, is_read);


--
-- Name: idx_photos_listing; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_photos_listing ON public.photos USING btree (listing_id);


--
-- Name: idx_photos_property; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_photos_property ON public.photos USING btree (property_id);


--
-- Name: idx_properties_owner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_properties_owner ON public.properties USING btree (owner_id);


--
-- Name: idx_properties_verified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_properties_verified ON public.properties USING btree (is_verified);


--
-- Name: idx_reports_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reports_status ON public.reports USING btree (status);


--
-- Name: idx_reviews_property; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_property ON public.reviews USING btree (property_id);


--
-- Name: idx_visits_property; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_visits_property ON public.verification_visits USING btree (property_id);


--
-- Name: mission_inquiries_admin_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX mission_inquiries_admin_idx ON public.mission_inquiries USING btree (status, created_at DESC);


--
-- Name: mission_leads_review_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX mission_leads_review_idx ON public.mission_leads USING btree (verification_status, is_published, created_at DESC);


--
-- Name: photos_property_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX photos_property_type_idx ON public.photos USING btree (property_id, listing_type_id) WHERE (property_id IS NOT NULL);


--
-- Name: listing_amenities listing_amenities_amenity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_amenities
    ADD CONSTRAINT listing_amenities_amenity_id_fkey FOREIGN KEY (amenity_id) REFERENCES public.amenities(id) ON DELETE CASCADE;


--
-- Name: listing_amenities listing_amenities_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_amenities
    ADD CONSTRAINT listing_amenities_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: photos listing_photos_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT listing_photos_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: listings listings_listing_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_listing_type_id_fkey FOREIGN KEY (listing_type_id) REFERENCES public.listing_types(id);


--
-- Name: listings listings_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: mission_inquiries mission_inquiries_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_inquiries
    ADD CONSTRAINT mission_inquiries_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.mission_leads(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: photos photos_listing_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT photos_listing_type_id_fkey FOREIGN KEY (listing_type_id) REFERENCES public.listing_types(id) ON DELETE CASCADE;


--
-- Name: photos photos_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT photos_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: properties properties_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.properties
    ADD CONSTRAINT properties_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: registration_payments registration_payments_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_payments
    ADD CONSTRAINT registration_payments_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: registration_payments registration_payments_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_payments
    ADD CONSTRAINT registration_payments_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES public.users(id);


--
-- Name: reports reports_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: reports reports_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: reports reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: saved_listings saved_listings_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_listings
    ADD CONSTRAINT saved_listings_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;


--
-- Name: saved_listings saved_listings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_listings
    ADD CONSTRAINT saved_listings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_preferences user_preferences_preferred_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_preferred_type_id_fkey FOREIGN KEY (preferred_type_id) REFERENCES public.listing_types(id) ON DELETE SET NULL;


--
-- Name: user_preferences user_preferences_reference_point_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_reference_point_id_fkey FOREIGN KEY (reference_point_id) REFERENCES public.reference_points(id) ON DELETE SET NULL;


--
-- Name: user_preferences user_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: verification_visits verification_visits_property_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_visits
    ADD CONSTRAINT verification_visits_property_id_fkey FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE;


--
-- Name: verification_visits verification_visits_visited_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_visits
    ADD CONSTRAINT verification_visits_visited_by_fkey FOREIGN KEY (visited_by) REFERENCES public.users(id);


--
-- PostgreSQL database dump complete
--

\unrestrict YEFrC18rZf90bZJPfVoCaIEnL75Dr7LsfPMVyS3ycuQgGhD88weVYSMzT2m9ILi

