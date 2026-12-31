// Home page: tap a question, see an example answer. Fixed examples, not live AI.
(function () {
  var box = document.getElementById('try'); if (!box) return;
  var D = {
    dental: [
      ['Are you open on Saturdays?', 'Yes, Saturdays from 9 to 1. Would you like to come in? Leave your name and number and the team will confirm a time.', 'Answered', 'Then asked for their details'],
      ['I have bad tooth pain', "I’m sorry to hear that. Please call the clinic now on 555⁠-⁠0100. If your face is swelling or it’s hard to breathe, call emergency services first.", 'Urgent', 'Phone number given right away'],
      ['How much is whitening?', "It depends on the treatment, so I don’t want to guess. Leave your number and the team will send you the price.", "Didn’t guess", 'Asked for their details instead']],
    law: [
      ['Do you handle divorce cases?', 'Yes, family law is one of our areas. Would you like a consultation? Leave your name and number and a lawyer will reply.', 'Answered', 'Then asked for their details'],
      ['Will I win my case?', "I can’t give legal advice, but a lawyer here can look at it properly. Can I take your name and a short summary?", "Didn’t guess", 'Passed to a lawyer'],
      ['I have a court date tomorrow', 'Please call the office now on 555⁠-⁠0100 so a lawyer can speak to you today.', 'Urgent', 'Phone number given right away']],
    cleaning: [
      ['Do you do move-out cleans?', 'Yes, we do. Which area are you in, how many rooms, and what date do you need?', 'Answered', 'Then asked for the job details'],
      ['How much for a 2-bedroom home?', "The price depends on the condition and the extras, so I won’t guess. Share your address and the team will send a quote.", "Didn’t guess", 'Collected a quote request'],
      ['A pipe burst, can you come now?', "That needs a plumber first. For the clean-up, call us on 555⁠-⁠0100 and we’ll tell you how soon we can come.", 'Urgent', 'Phone number given right away']],
    restaurant: [
      ['Table for four on Friday?', 'I can send that request to the team. What time, and what name and number should I put it under?', 'Answered', 'Booking request collected'],
      ['Do you have vegan dishes?', 'Yes, they are marked on the menu. Do you have any allergies the kitchen should know about?', 'Answered', 'From the menu it was given'],
      ['Is the soup safe with a nut allergy?', "I’m not certain, so I won’t guess with an allergy. Please call the kitchen on 555⁠-⁠0100 before you order.", "Didn’t guess", 'Sent to a person']]
  };
  var ms = box.querySelector('.ms'), ok = box.querySelector('.ok'), qs = box.querySelector('.qs'), link = box.querySelector('.real a');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches, key = 'dental', timer;
  function p(cls, text) { var e = document.createElement('p'); e.className = 'm ' + cls; e.textContent = text; return e; }
  function ask(row, instant) {
    clearTimeout(timer);
    Array.prototype.forEach.call(qs.children, function (b) { b.classList.toggle('used', b.textContent === row[0]); });
    ms.textContent = ''; ms.appendChild(p('u', row[0])); ok.classList.add('wait');
    var dots = document.createElement('p'); dots.className = 'm a dots'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>';
    function done() {
      if (dots.parentNode) ms.removeChild(dots);
      ms.appendChild(p('a', row[1])); ok.children[0].textContent = row[2]; ok.children[1].textContent = row[3]; ok.classList.remove('wait');
    }
    if (still || instant) return done();
    ms.appendChild(dots); timer = setTimeout(done, 700);
  }
  function pick(k) {
    key = k; qs.textContent = '';
    D[k].forEach(function (row) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = row[0];
      b.addEventListener('click', function () { ask(row); }); qs.appendChild(b);
    });
    box.querySelectorAll('.tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === k)); });
    link.setAttribute('href', '/demos/' + k);
  }
  box.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () { pick(b.getAttribute('data-k')); ask(D[key][0]); });
  });
  pick('dental'); ask(D.dental[0], true);
})();
