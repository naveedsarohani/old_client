import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { X, MapPin, Loader2 } from 'lucide-react';
import MainContent from '../../../components/app/MainContent.jsx';
import MapPickerModal from '../../../components/common/MapPickerModal.jsx';
import CountrySelect from '../../../components/common/CountrySelect.jsx';
import { addCompany } from '../../../features/companySlice.js';
import { updateUser } from '../../../features/authSlice.js';
import InputError from '../../../components/common/InputError.jsx';

function AddCompany() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
//Nothing, just checking
  const { company, loading, errors } = useSelector((state) => state.company);
  const [showMapModal, setShowMapModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [charCount, setCharCount] = useState(0);
  // Pass C / Task 6 — country field (required, ISO 3166-1 alpha-2).
  const [country, setCountry] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    formData.set('domain', formData.get('domain').replace(/^(https?:\/\/)?(www\.)?/, '').trim());
    formData.set('tags', formData.get('size'));
    // Pass C / Task 6 — country is captured by CountrySelect into local
    // state (the hidden input also carries it, but we set explicitly so
    // omissions are caught here rather than silently shipping empty).
    formData.set('country', country);

    const res = await dispatch(addCompany(formData));
    if (addCompany.fulfilled.match(res)) {
      const companyId = (res.payload.data || res.payload)?.id;
      if (companyId) {
        await dispatch(updateUser({ company_id: companyId }));
      }
      // Pass B / Task 1 FE — post-signup destination is the License page,
      // not the assessment. OnboardingGuard routes any assessment access
      // back here until an admin approves the license application.
      navigate('/license');
    }
  };

  useEffect(() => {
    if (company) navigate(-1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run only on mount: redirect away if company already existed before landing here

  return (
    <MainContent title="Add Your Company" description="Add your company to ensure it's protection from every perspective">
      <div className="flex items-center justify-between bg-white px-4 sm:px-6 lg:px-10 rounded-t-lg">
        <h2 className="pt-4 sm:pt-6 lg:pt-8 text-lg sm:text-xl lg:text-2xl font-bold text-guardian-navy" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
          Add Your Organization
        </h2>
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-guardian-navy transition-colors p-2">
          <X size={28} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="px-4 sm:px-6 lg:px-10 py-4 sm:py-6 lg:py-8 bg-white rounded-b-lg">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Organization Name *</label>
            <input type="text" name="name" className={`w-full px-4 py-3 border ${errors?.name ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary`} placeholder="e.g., Acme Corporation" />
            <InputError error={errors?.name} />
          </div>

          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Website / Domain *</label>
            <input type="text" name="domain" className={`w-full px-4 py-3 border ${errors?.domain ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary`} placeholder="company.com" />
            <InputError error={errors?.domain} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Industry *</label>
            <div className="relative">
              <select name="industry" className={`w-full px-4 py-3 border ${errors?.industry ? 'border-red-500' : 'border-gray-200'} rounded-xl appearance-none text-sm focus:outline-none focus:ring-1 focus:ring-primary`}>
                <option value="">Select Industry</option>
                <option value="Technology">Technology</option>
                <option value="Finance">Finance</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Retail">Retail</option>
                <option value="Education">Education</option>
                <option value="Government">Government</option>
                <option value="Other">Other</option>
              </select>
              <img src="/images/blue-arrow-down.svg" alt="" className="absolute right-4 top-1/2 -translate-y-1/2 w-3 pointer-events-none" />
            </div>
            <InputError error={errors?.industry} />
          </div>

          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Company Size *</label>
            <div className="relative">
              <select name="size" className={`w-full px-4 py-3 border ${errors?.size ? 'border-red-500' : 'border-gray-200'} rounded-xl appearance-none text-sm focus:outline-none focus:ring-1 focus:ring-primary`}>
                <option value="">Select Size</option>
                <option value="1-50">1-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="201-500">201-500 employees</option>
                <option value="500+">500+ employees</option>
              </select>
              <img src="/images/blue-arrow-down.svg" alt="" className="absolute right-4 top-1/2 -translate-y-1/2 w-3 pointer-events-none" />
            </div>
            <InputError error={errors?.size} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-1 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Email</label>
            <input type="email" name="email" className={`w-full px-4 py-3 border ${errors?.email ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary`} placeholder="contact@company.com" />
            <InputError error={errors?.email} />
          </div>
        </div>

        <div className="mb-4 sm:mb-6">
          <label className="block text-sm font-medium text-guardian-navy mb-2">Description</label>
          <textarea name="description" rows="4" maxLength="500" onChange={(e) => setCharCount(e.target.value.length)} className={`w-full px-4 py-3 border ${errors?.description ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary`} />
          <div className="flex justify-between items-start">
            <div><InputError error={errors?.description} /></div>
            <p className="text-xs text-gray-400">{charCount}/500</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Country *</label>
            <CountrySelect
              name="country"
              value={country}
              onChange={setCountry}
              error={!!errors?.country}
              placeholder="Select country"
            />
            <InputError error={errors?.country} />
          </div>

          <div>
            <label className="block text-sm font-medium text-guardian-navy mb-2">Location *</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input type="text" name="location" readOnly value={selectedLocation} placeholder="Select from map" className={`w-full pl-12 pr-24 py-3 border ${errors?.location ? 'border-red-500' : 'border-gray-200'} rounded-xl text-sm cursor-default focus:outline-none`} />
              <button type="button" onClick={() => setShowMapModal(true)} className="absolute right-4 top-1/2 -translate-y-1/2 text-primary hover:opacity-80 text-xs font-medium">
                Open Map
              </button>
            </div>
            <InputError error={errors?.location} />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 justify-end pt-4">
          <button type="button" onClick={() => navigate('/dashboard')} className="w-full sm:w-auto px-8 py-3 border-2 border-gray-300 text-guardian-navy rounded-full font-medium text-sm hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="w-full sm:w-auto px-8 py-3 bg-primary text-white rounded-full font-medium text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="animate-spin w-4 h-4" />}
            {loading ? 'Creating...' : 'Finish Create'}
          </button>
        </div>
      </form>

      {showMapModal && <MapPickerModal onClose={() => setShowMapModal(false)} onConfirm={(addr) => setSelectedLocation(addr)} />}
    </MainContent>
  );
}

export default AddCompany;
